import express from "express";
import multer from "multer";
import { inferXray, uploadXray } from "../controllers/inferController.js";

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

router.post("/upload-xray", upload.single("image"), uploadXray);
router.post("/infer", inferXray);

export default router;
