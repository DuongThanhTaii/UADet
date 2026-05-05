import { query } from "../db/db.js";

export const getPatientByPatientId = async (patientId) => {
  const result = await query("SELECT * FROM patients WHERE patient_id = $1", [patientId]);
  return result.rows[0] || null;
};

export const upsertPatient = async ({
  patientId,
  originalUrl = null,
  roiUrl,
  bbUrl = null,
  captionText,
}) => {
  const result = await query(
    `INSERT INTO patients (patient_id, original_url, roi_url, bb_url, caption_text)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (patient_id)
     DO UPDATE SET
       original_url = EXCLUDED.original_url,
       roi_url = EXCLUDED.roi_url,
       bb_url = EXCLUDED.bb_url,
       caption_text = EXCLUDED.caption_text
     RETURNING *`,
    [patientId, originalUrl, roiUrl, bbUrl, captionText]
  );

  return result.rows[0];
};

export const listPatients = async () => {
  const result = await query(
    "SELECT * FROM patients ORDER BY created_at DESC, patient_id ASC"
  );
  return result.rows;
};

export const deletePatientByPatientId = async (patientId) => {
  const result = await query(
    "DELETE FROM patients WHERE patient_id = $1 RETURNING *",
    [patientId]
  );
  return result.rows[0] || null;
};
