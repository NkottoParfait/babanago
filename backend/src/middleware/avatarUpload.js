import multer from 'multer';

const acceptedTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter(_req, file, callback) {
    if (!acceptedTypes.has(file.mimetype)) {
      return callback(new Error('Format non accepté. Choisissez une image JPG, PNG, WEBP ou GIF.'));
    }
    return callback(null, true);
  },
});

export const receiveAvatar = (req, res, next) => {
  upload.single('avatar')(req, res, (error) => {
    if (!error) return next();
    const tooLarge = error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE';
    return res.status(tooLarge ? 413 : 400).json({
      message: tooLarge ? 'La photo dépasse la taille maximale de 5 Mo.' : error.message,
    });
  });
};
