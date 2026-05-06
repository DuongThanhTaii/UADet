import path from "path";
import {
  deleteCloudinaryAsset,
  uploadBufferToCloudinary,
} from "../services/cloudinaryService.js";
import {
  deletePatientByPatientId,
  listPatients,
  upsertPatient,
} from "../services/patientService.js";

const IMAGE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp"]);

const normalizeName = (name) => name.replaceAll("\\", "/");

const parseImageRole = (fileNameNoExt) => {
  if (fileNameNoExt.endsWith("_roi")) return { role: "roi", patientId: fileNameNoExt.slice(0, -4) };
  if (fileNameNoExt.endsWith("_bb")) return { role: "bb", patientId: fileNameNoExt.slice(0, -3) };
  if (fileNameNoExt.endsWith("_gt")) return { role: "ignore", patientId: null };
  return { role: "original", patientId: fileNameNoExt };
};

const parseUploadFiles = (files) => {
  const groups = new Map();
  const reportsByDir = new Map();
  const reportsByPatientId = new Map();
  const globalReports = [];

  for (const file of files) {
    const full = normalizeName(file.originalname);
    const base = path.posix.basename(full);
    const dir = path.posix.dirname(full);
    const ext = path.extname(base).toLowerCase();
    const baseNoExt = path.parse(base).name;

    if (ext === ".txt") {
      const content = file.buffer.toString("utf8").trim();
      if (!content) continue;
      if (base.toLowerCase() === "report.txt") {
        if (dir && dir !== ".") {
          reportsByDir.set(dir, content);
        } else {
          globalReports.push(content);
        }
        continue;
      }
      const patientMatch = baseNoExt.match(/^(.+)_report$/i);
      if (patientMatch) {
        reportsByPatientId.set(patientMatch[1], content);
      }
      continue;
    }

    if (!IMAGE_EXTENSIONS.has(ext)) continue;
    const { role, patientId } = parseImageRole(baseNoExt);
    if (role === "ignore" || !patientId) continue;

    if (!groups.has(patientId)) {
      groups.set(patientId, {
        patientId,
        dir,
        original: null,
        roi: null,
        bb: null,
        caption: null,
      });
    }

    const group = groups.get(patientId);
    if (role === "original") group.original = file;
    if (role === "roi") group.roi = file;
    if (role === "bb") group.bb = file;
  }

  for (const group of groups.values()) {
    group.caption =
      reportsByPatientId.get(group.patientId) ||
      reportsByDir.get(group.dir) ||
      (globalReports.length === 1 ? globalReports[0] : null);
  }

  return [...groups.values()];
};

const uploadPatientGroup = async (group) => {
  const { patientId, original, roi, bb, caption } = group;

    if (!original || !roi || !caption) {
      return {
        success: false,
        patientId,
      message: "Missing required files. Need original image, roi image and report caption",
      };
    }

  let originalUploaded;
  let roiUploaded;
  let bbUploaded;

  try {
    [originalUploaded, roiUploaded, bbUploaded] = await Promise.all([
      uploadBufferToCloudinary(original.buffer, {
        folder: `patients/${patientId}/original`,
        public_id: `${patientId}_original`,
      }),
      uploadBufferToCloudinary(roi.buffer, {
        folder: `patients/${patientId}/roi`,
        public_id: `${patientId}_roi`,
      }),
      bb
        ? uploadBufferToCloudinary(bb.buffer, {
            folder: `patients/${patientId}/bb`,
            public_id: `${patientId}_bb`,
          })
        : Promise.resolve(null),
    ]);
  } catch (error) {
    if (error.code === "FILE_TOO_LARGE") {
      return {
        success: false,
        patientId,
        message: error.message,
      };
    }
    throw error;
  }

  const patient = await upsertPatient({
    patientId,
    originalUrl: originalUploaded.secure_url,
    roiUrl: roiUploaded.secure_url,
    bbUrl: bbUploaded?.secure_url ?? null,
    captionText: caption,
  });

  return {
    success: true,
    patientId: patient.patient_id,
    roiUrl: patient.roi_url,
    bbUrl: patient.bb_url,
    caption: patient.caption_text,
  };
};

export const adminUploadPatient = async (req, res) => {
  try {
    const files = req.files || [];
    if (!files.length) {
      res.status(400).json({ message: "No files uploaded" });
      return;
    }

    const groups = parseUploadFiles(files);
    if (!groups.length) {
      res.status(400).json({ message: "No valid patient files found" });
      return;
    }

    const results = [];
    for (const group of groups) {
      const item = await uploadPatientGroup(group);
      results.push(item);
    }

    if (results.length === 1) {
      res.json(results[0]);
      return;
    }

    res.json({
      success: results.some((item) => item.success),
      results,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to upload patient files" });
  }
};

export const adminListPatients = async (_req, res) => {
  try {
    const patients = await listPatients();
    res.json(patients);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to list patients" });
  }
};

export const adminDeletePatient = async (req, res) => {
  try {
    const { patientId } = req.params;
    const deleted = await deletePatientByPatientId(patientId);
    if (!deleted) {
      res.status(404).json({ message: "Patient not found" });
      return;
    }

    await Promise.all([
      deleteCloudinaryAsset(`patients/${patientId}/original/${patientId}_original`),
      deleteCloudinaryAsset(`patients/${patientId}/roi/${patientId}_roi`),
      deleteCloudinaryAsset(`patients/${patientId}/bb/${patientId}_bb`),
    ]);

    res.json({ success: true, patientId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to delete patient" });
  }
};
