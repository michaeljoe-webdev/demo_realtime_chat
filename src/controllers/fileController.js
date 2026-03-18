const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { pool } = require('../../config/database');
const RoomModel = require('../models/Room');

const allowedMimeTypes = (
  process.env.ALLOWED_FILE_TYPES ||
  'image/jpeg,image/png,image/gif,image/webp,application/pdf,text/plain'
).split(',');

const maxFileSize = parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024;

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, process.env.UPLOAD_DIR || 'uploads');
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  },
});

// multer 2.x: fileFilter must call cb(null, true/false) — do NOT throw
const fileFilter = (req, file, cb) => {
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', file.fieldname), false);
  }
};

const upload = multer({ storage, limits: { fileSize: maxFileSize }, fileFilter });

class FileController {
  static getUploadMiddleware() {
    return upload.single('file');
  }

  static async uploadFile(req, res) {
    try {
      if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

      const { roomId } = req.body;

      if (roomId) {
        const isMember = await RoomModel.isMember(roomId, req.user.id);
        if (!isMember) return res.status(403).json({ error: 'Not a member of this room' });
      }

      const fileUrl = `/uploads/${req.file.filename}`;
      const fileId = uuidv4();

      await pool.query(
        `INSERT INTO files (id, original_name, stored_name, mime_type, size, url, uploaded_by, room_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [fileId, req.file.originalname, req.file.filename, req.file.mimetype,
         req.file.size, fileUrl, req.user.id, roomId || null]
      );

      res.status(201).json({
        file: {
          id: fileId,
          originalName: req.file.originalname,
          url: fileUrl,
          mimeType: req.file.mimetype,
          size: req.file.size,
        },
      });
    } catch (err) {
      console.error('[File] Upload error:', err);
      res.status(500).json({ error: 'File upload failed' });
    }
  }

  static handleUploadError(err, req, res, next) {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({
          error: `File too large. Max size is ${maxFileSize / 1024 / 1024}MB`,
        });
      }
      if (err.code === 'LIMIT_UNEXPECTED_FILE') {
        return res.status(415).json({
          error: `File type not allowed. Permitted: ${allowedMimeTypes.join(', ')}`,
        });
      }
      return res.status(400).json({ error: `Upload error: ${err.message}` });
    }
    next(err);
  }
}

module.exports = FileController;
