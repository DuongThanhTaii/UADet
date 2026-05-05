import { ArrowLeft, FolderUp, RefreshCw, Trash2, Upload } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import {
  adminDeletePatient,
  adminGetPatients,
  adminUploadPatient,
} from "../api/api";

const IMAGE_EXTENSIONS = [".png", ".jpg", ".jpeg", ".webp"];

const normalizePath = (name) => name.replaceAll("\\", "/");
const getDir = (name) => {
  const full = normalizePath(name);
  const index = full.lastIndexOf("/");
  return index === -1 ? "." : full.slice(0, index);
};

const getBase = (name) => normalizePath(name).split("/").pop();
const removeExt = (name) => name.replace(/\.[^/.]+$/, "");

const parseRole = (baseNoExt) => {
  if (baseNoExt.endsWith("_roi")) return { role: "roi", patientId: baseNoExt.slice(0, -4) };
  if (baseNoExt.endsWith("_bb")) return { role: "bb", patientId: baseNoExt.slice(0, -3) };
  if (baseNoExt.endsWith("_gt")) return { role: "ignore", patientId: null };
  return { role: "original", patientId: baseNoExt };
};

const buildGroups = (fileList) => {
  const files = [...fileList];
  const groups = new Map();
  const reportsByDir = new Map();
  const globalReports = [];

  files.forEach((file) => {
    const full = file.webkitRelativePath || file.name;
    const base = getBase(full);
    const ext = base.slice(base.lastIndexOf(".")).toLowerCase();
    const dir = getDir(full);

    if (ext === ".txt" && base.toLowerCase() === "report.txt") {
      if (dir !== ".") reportsByDir.set(dir, file);
      else globalReports.push(file);
      return;
    }

    if (!IMAGE_EXTENSIONS.includes(ext)) return;

    const baseNoExt = removeExt(base);
    const { role, patientId } = parseRole(baseNoExt);
    if (role === "ignore" || !patientId) return;

    if (!groups.has(patientId)) {
      groups.set(patientId, { patientId, dir, files: [] });
    }
    groups.get(patientId).files.push(file);
  });

  const result = [...groups.values()].map((group) => {
    const report =
      reportsByDir.get(group.dir) || (globalReports.length === 1 ? globalReports[0] : null);
    return {
      ...group,
      files: report ? [...group.files, report] : group.files,
    };
  });

  return result;
};

function AdminPage() {
  const [patients, setPatients] = useState([]);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [uploadStatus, setUploadStatus] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isLoadingPatients, setIsLoadingPatients] = useState(true);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef(null);
  const updateInputRef = useRef(null);
  const [updateTargetPatient, setUpdateTargetPatient] = useState(null);

  const groups = useMemo(() => buildGroups(selectedFiles), [selectedFiles]);

  const fetchPatients = async () => {
    try {
      setIsLoadingPatients(true);
      const data = await adminGetPatients();
      setPatients(data);
    } catch (error) {
      console.error(error);
      toast.error("Failed to load patients");
    } finally {
      setIsLoadingPatients(false);
    }
  };

  useEffect(() => {
    fetchPatients();
  }, []);

  const uploadGroup = async (group, idx) => {
    try {
      const response = await adminUploadPatient(group.files);
      const ok = response.success || response.matched || Boolean(response.roiUrl);
      setUploadStatus((prev) =>
        prev.map((item, itemIndex) =>
          itemIndex === idx
            ? {
                ...item,
                status: ok ? "success" : "failed",
                message: response.message || (ok ? "Uploaded" : "Failed"),
              }
            : item
        )
      );
      return ok;
    } catch (error) {
      setUploadStatus((prev) =>
        prev.map((item, itemIndex) =>
          itemIndex === idx
            ? {
                ...item,
                status: "failed",
                message: "Upload failed",
              }
            : item
        )
      );
      return false;
    }
  };

  const handleUpload = async () => {
    if (groups.length === 0) {
      toast.warning("No valid patient groups found");
      return;
    }
    setIsUploading(true);
    setUploadStatus(groups.map((group) => ({ patientId: group.patientId, status: "pending" })));

    let successCount = 0;
    for (let i = 0; i < groups.length; i += 1) {
      const ok = await uploadGroup(groups[i], i);
      if (ok) successCount += 1;
    }

    if (successCount > 0) toast.success(`Uploaded ${successCount}/${groups.length} patients`);
    if (successCount < groups.length) toast.error("Some patient uploads failed");

    await fetchPatients();
    setIsUploading(false);
  };

  const onDeletePatient = async (patientId) => {
    try {
      await adminDeletePatient(patientId);
      setPatients((prev) => prev.filter((item) => item.patient_id !== patientId));
      toast.success(`Deleted ${patientId}`);
    } catch (error) {
      console.error(error);
      toast.error("Delete failed");
    }
  };

  const onChooseUpdateFiles = (patientId) => {
    setUpdateTargetPatient(patientId);
    updateInputRef.current?.click();
  };

  const onUpdateFilesSelected = async (fileList) => {
    if (!fileList?.length || !updateTargetPatient) return;
    const group = buildGroups(fileList).find((item) => item.patientId === updateTargetPatient);
    if (!group) {
      toast.warning(`No files matched patient ${updateTargetPatient}`);
      return;
    }
    try {
      await adminUploadPatient(group.files);
      toast.success(`Updated ${updateTargetPatient}`);
      await fetchPatients();
    } catch (error) {
      console.error(error);
      toast.error("Update failed");
    } finally {
      setUpdateTargetPatient(null);
    }
  };

  return (
    <div className="min-h-screen px-6 py-6 text-slate-100">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Admin Console</p>
            <h1 className="text-2xl font-semibold">Patient Dataset Manager</h1>
          </div>
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl border border-edge bg-panel px-4 py-2 text-sm text-slate-200 transition hover:border-accent hover:text-accent"
          >
            <ArrowLeft size={16} />
            Back to Chat
          </Link>
        </header>

        <section className="rounded-2xl border border-edge bg-panel/90 p-5">
          <p className="mb-3 text-sm text-slate-300">
            Upload folder or multi files with format: `id.png`, `id_roi.png`, `id_bb.png`
            (optional), `report.txt`.
          </p>

          <div
            className={`mb-4 rounded-xl border border-dashed p-6 text-center transition ${
              dragging ? "border-accent bg-accentSoft/30" : "border-edge bg-panelSoft/40"
            }`}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              const dropped = [...(event.dataTransfer.files || [])];
              setSelectedFiles(dropped);
            }}
          >
            <p className="text-sm text-slate-300">Drag and drop patient files/folders here</p>
            <p className="mt-1 text-xs text-slate-500">
              Then click upload to process grouped patients automatically.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-ink hover:bg-emerald-300"
            >
              <FolderUp size={16} />
              Select Folder/Files
            </button>
            <button
              type="button"
              disabled={isUploading}
              onClick={handleUpload}
              className="inline-flex items-center gap-2 rounded-xl border border-edge bg-panelSoft px-4 py-2 text-sm text-slate-100 transition hover:border-accent disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Upload size={16} />
              {isUploading ? "Uploading..." : `Upload ${groups.length} Group(s)`}
            </button>
          </div>

          <input
            ref={inputRef}
            type="file"
            multiple
            webkitdirectory="true"
            directory=""
            className="hidden"
            onChange={(event) => {
              const files = [...(event.target.files || [])];
              setSelectedFiles(files);
              event.target.value = "";
            }}
          />

          <input
            ref={updateInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(event) => {
              onUpdateFilesSelected([...(event.target.files || [])]);
              event.target.value = "";
            }}
          />

          <div className="mt-4 grid gap-2 md:grid-cols-2 lg:grid-cols-3">
            {groups.map((group) => {
              const status = uploadStatus.find((item) => item.patientId === group.patientId);
              return (
                <div key={group.patientId} className="rounded-xl border border-edge bg-panelSoft/70 p-3">
                  <p className="font-mono text-xs text-accent">{group.patientId}</p>
                  <p className="text-xs text-slate-400">{group.files.length} files</p>
                  {status && (
                    <p
                      className={`mt-1 text-xs ${
                        status.status === "success"
                          ? "text-emerald-400"
                          : status.status === "failed"
                            ? "text-rose-400"
                            : "text-amber-400"
                      }`}
                    >
                      {status.status}: {status.message || "Processing"}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-edge bg-panel/90 p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Patients In Database</h2>
            <button
              type="button"
              onClick={fetchPatients}
              className="inline-flex items-center gap-2 rounded-xl border border-edge px-3 py-2 text-sm text-slate-300 hover:border-accent hover:text-accent"
            >
              <RefreshCw size={15} />
              Refresh
            </button>
          </div>

          <div className="thin-scrollbar overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr className="border-b border-edge text-slate-400">
                  <th className="px-3 py-2">Patient ID</th>
                  <th className="px-3 py-2">ROI</th>
                  <th className="px-3 py-2">BB</th>
                  <th className="px-3 py-2">Created</th>
                  <th className="px-3 py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoadingPatients && (
                  <tr>
                    <td className="px-3 py-4 text-slate-400" colSpan={5}>
                      Loading...
                    </td>
                  </tr>
                )}
                {!isLoadingPatients && patients.length === 0 && (
                  <tr>
                    <td className="px-3 py-4 text-slate-400" colSpan={5}>
                      No patients found.
                    </td>
                  </tr>
                )}
                {patients.map((patient) => (
                  <tr key={patient.id} className="border-b border-edge/50">
                    <td className="px-3 py-2 font-mono text-xs text-slate-200">{patient.patient_id}</td>
                    <td className="px-3 py-2">
                      <img src={patient.roi_url} alt="ROI" className="h-14 w-14 rounded-md object-cover" />
                    </td>
                    <td className="px-3 py-2">
                      {patient.bb_url ? (
                        <img src={patient.bb_url} alt="BB" className="h-14 w-14 rounded-md object-cover" />
                      ) : (
                        <span className="text-xs text-slate-500">N/A</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-xs text-slate-400">
                      {new Date(patient.created_at).toLocaleString()}
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => onChooseUpdateFiles(patient.patient_id)}
                          className="rounded-lg border border-edge px-2 py-1 text-xs text-slate-300 hover:border-accent hover:text-accent"
                        >
                          Update
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePatient(patient.patient_id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 px-2 py-1 text-xs text-rose-300 hover:bg-rose-500/10"
                        >
                          <Trash2 size={12} />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

export default AdminPage;
