import express from "express";
import multer from "multer";
import {
  adminDeletePatient,
  adminListPatients,
  adminUploadPatient,
} from "../controllers/adminController.js";

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

router.post("/admin/upload-patient", upload.array("files"), adminUploadPatient);
router.get("/admin/patients", adminListPatients);
router.delete("/admin/patients/:patientId", adminDeletePatient);

export default router;
