import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import multer from "multer";
import Ticket from "./ticket.model.js";
import Attachment from "./attachment.model.js";

const UPLOAD_DIR = path.resolve(process.cwd(), "uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const MAX_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED = {
  ".png": ["image/png"],
  ".jpg": ["image/jpeg"],
  ".jpeg": ["image/jpeg"],
  ".pdf": ["application/pdf"],
  ".txt": ["text/plain"],
  ".doc": ["application/msword"],
  ".docx": ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
};

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    // random name on disk, so the user's file name can never be used as a path
    filename: (req, file, cb) =>
      cb(null, crypto.randomUUID() + path.extname(file.originalname).toLowerCase()),
  }),
  limits: { fileSize: MAX_SIZE, files: 1 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED[ext]?.includes(file.mimetype)) {
      return cb(new Error("File type not allowed. Use PNG, JPG, PDF, TXT, DOC or DOCX."));
    }
    cb(null, true);
  },
});

// Same visibility rules as the ticket list
const accessFilter = (user) => {
  const base = { isArchived: { $ne: true } };
  if (user.role === "admin") return base;
  if (user.role === "agent") {
    return { ...base, $or: [{ assignedTo: user.id }, { createdBy: user.id }] };
  }
  return { ...base, createdBy: user.id };
};

const isObjectId = (v) => /^[a-f\d]{24}$/i.test(String(v || ""));

const loadTicket = async (req, res, next) => {
  if (!isObjectId(req.params.id)) {
    return res.status(404).json({ success: false, message: "Ticket not found" });
  }
  const ticket = await Ticket.findOne({ _id: req.params.id, ...accessFilter(req.user) });
  if (!ticket) {
    return res.status(404).json({ success: false, message: "Ticket not found" });
  }
  req.ticket = ticket;
  next();
};

const runUpload = (req, res, next) => {
  upload.single("file")(req, res, (err) => {
    if (!err) return next();
    const message =
      err.code === "LIMIT_FILE_SIZE" ? "File is too large (max 5 MB)" : err.message || "Upload failed";
    res.status(400).json({ success: false, message });
  });
};

const saveAttachment = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: "Choose a file to upload" });
  }
  const doc = await Attachment.create({
    ticket: req.ticket._id,
    storageKey: req.file.filename,
    originalName: path.basename(req.file.originalname),
    mimeType: req.file.mimetype,
    size: req.file.size,
    uploadedBy: req.user.id,
  });
  res.status(201).json({ success: true, data: doc });
};

// access is checked BEFORE the file is saved
export const uploadAttachment = [loadTicket, runUpload, saveAttachment];

export const listAttachments = [
  loadTicket,
  async (req, res) => {
    const items = await Attachment.find({ ticket: req.ticket._id })
      .sort({ createdAt: -1 })
      .populate("uploadedBy", "fullName");
    res.json({ success: true, data: items });
  },
];

export const downloadAttachment = [
  loadTicket,
  async (req, res) => {
    if (!isObjectId(req.params.attId)) {
      return res.status(404).json({ success: false, message: "File not found" });
    }
    const att = await Attachment.findOne({ _id: req.params.attId, ticket: req.ticket._id });
    if (!att) return res.status(404).json({ success: false, message: "File not found" });

    const file = path.join(UPLOAD_DIR, path.basename(att.storageKey));
    if (!fs.existsSync(file)) {
      return res.status(404).json({ success: false, message: "File is missing on the server" });
    }
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.download(file, att.originalName);
  },
];