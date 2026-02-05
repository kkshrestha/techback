import fs from "fs";
import { Op, fn, col, where } from "sequelize";
import Certificate from "../models/certificate-model.js";

/** GET /api/certificate */
export const getCertificates = async (req, res) => {
  try {
    const certs = await Certificate.findAll({ order: [["createdAt", "DESC"]] });
    res.status(200).json(certs);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to get certificates" });
  }
};

/** GET /api/certificate/:id */
export const getCertificateById = async (req, res) => {
  try {
    const cert = await Certificate.findByPk(req.params.id);
    if (!cert) return res.status(404).json({ message: "Certificate not found" });
    res.status(200).json(cert);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to get certificate" });
  }
};

/** GET /api/certificate/verify/:code  (PUBLIC) */
export const verifyCertificate = async (req, res) => {
  try {
    const code = (req.params.code ?? "").trim();
    if (!code) return res.status(400).json({ message: "Certificate code is required" });

    const cert = await Certificate.findOne({
      where: where(fn("lower", col("certificateNo")), code.toLowerCase()),
    });

    if (!cert) return res.status(404).json({ message: "Certificate not found" });
    res.status(200).json(cert); // fields match your frontend component
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to verify certificate" });
  }
};

/** POST /api/certificate/add  (PROTECTED) */
export const addCertificate = async (req, res) => {
  try {
    const {
      certificateNo,
      fullName,
      dateOfBirth,
      address,
      course,
      certificateIssuedDate,
      courseStartDate,
      courseEndDate,
      trainerName,
      status,
    } = req.body;

    const image = req.files?.image ? `certificates/${req.files.image[0].filename}` : null;


    const created = await Certificate.create({
      certificateNo,
      fullName,
      dateOfBirth,
      address,
      course,
      certificateIssuedDate,
      courseStartDate,
      courseEndDate,
      trainerName,
      status,
      image,
    });

    res.status(201).json(created);
  } catch (error) {
    if (error.name === "SequelizeUniqueConstraintError") {
      return res.status(400).json({ message: "Certificate No already exists" });
    }
    console.error(error);
    res.status(500).json({ message: "Unable to add certificate" });
  }
};

/** PUT /api/certificate/update/:id  (PROTECTED) */
export const updateCertificate = async (req, res) => {
  try {
    const cert = await Certificate.findByPk(req.params.id);
    if (!cert) return res.status(404).json({ message: "Certificate not found" });

    const image = req.files?.image ? req.files.image[0].path : null;

    // delete old image only if a new one is uploaded
    if (image && cert.image && fs.existsSync(`./${cert.image}`)) {
      const stats = fs.lstatSync(`./${cert.image}`);
      if (stats.isFile()) fs.unlinkSync(`./${cert.image}`);
    }

    await cert.update({
      certificateNo: req.body.certificateNo ?? cert.certificateNo,
      fullName: req.body.fullName ?? cert.fullName,
      dateOfBirth: req.body.dateOfBirth ?? cert.dateOfBirth,
      address: req.body.address ?? cert.address,
      course: req.body.course ?? cert.course,
      certificateIssuedDate:
        req.body.certificateIssuedDate ?? cert.certificateIssuedDate,
      courseStartDate: req.body.courseStartDate ?? cert.courseStartDate,
      courseEndDate: req.body.courseEndDate ?? cert.courseEndDate,
      trainerName: req.body.trainerName ?? cert.trainerName,
      status: req.body.status ?? cert.status,
      image: image || cert.image,
    });

    res.status(200).json({ message: "Certificate updated successfully", certificate: cert });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to update certificate" });
  }
};

/** DELETE /api/certificate/delete/:id  (PROTECTED) */
export const deleteCertificate = async (req, res) => {
  try {
    const cert = await Certificate.findByPk(req.params.id);
    if (!cert) return res.status(404).json({ message: "Certificate not found" });

    if (cert.image && fs.existsSync(`./${cert.image}`)) {
      const stats = fs.lstatSync(`./${cert.image}`);
      if (stats.isFile()) fs.unlinkSync(`./${cert.image}`);
    }

    await cert.destroy();
    res.status(200).json({ message: "Certificate deleted" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to delete certificate" });
  }
};
