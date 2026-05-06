import path from "path";
import { uploadBufferToCloudinary } from "../services/cloudinaryService.js";
import { getPatientByPatientId } from "../services/patientService.js";
import { translateCaptionToVietnamese } from "../services/translationService.js";

const getPatientIdFromName = (filename) => {
  const parsed = path.parse(filename);
  return parsed.name;
};

export const uploadXray = async (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ message: "file is required" });
      return;
    }

    const patientId = getPatientIdFromName(path.basename(file.originalname));
    if (!patientId) {
      res.status(400).json({ message: "Invalid filename for patient id extraction" });
      return;
    }

    const uploaded = await uploadBufferToCloudinary(file.buffer, {
      folder: "xray/original",
      public_id: patientId,
    });

    const patient = await getPatientByPatientId(patientId);

    res.json({
      patientId,
      originalUrl: uploaded.secure_url,
      matched: Boolean(patient),
    });
  } catch (error) {
    console.error(error);
    if (error.code === "FILE_TOO_LARGE") {
      res.status(413).json({ message: error.message });
      return;
    }
    res.status(500).json({ message: "Failed to upload xray image" });
  }
};

export const inferXray = async (req, res) => {
  try {
    const { patientId } = req.body;
    if (!patientId) {
      res.status(400).json({ message: "patientId is required" });
      return;
    }

    const patient = await getPatientByPatientId(patientId);
    if (!patient) {
      res.json({
        matched: false,
        message: "Patient not found in database",
      });
      return;
    }

    const captionVi = await translateCaptionToVietnamese(patient.caption_text);

    res.json({
      matched: true,
      roiUrl: patient.roi_url,
      bbUrl: patient.bb_url,
      caption: captionVi,
      captionOriginal: patient.caption_text,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to infer xray image" });
  }
};
