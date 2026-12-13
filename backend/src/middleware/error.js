import multer from 'multer';
import { env } from '../config/env.js';

export const notFoundHandler = (req, res) => res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, _req, res, _next) => {
  let status = err.status || err.statusCode || 500;
  let message = err.message || 'Internal server error';
  const details = err.details;

  switch (err.code) {
    case 'ER_DUP_ENTRY': {
      status = 409;
      // "Duplicate entry 'x' for key 'products.sku'" (MySQL 8) / "... for key 'sku'" (MariaDB)
      const key = (err.sqlMessage?.match(/for key '([^']+)'/)?.[1] || 'field').split('.').pop();
      message = `A record with this ${key} already exists`;
      break;
    }
    case 'ER_ROW_IS_REFERENCED_2':
      status = 409;
      message = 'This record is in use by other records and cannot be deleted';
      break;
    case 'ER_NO_REFERENCED_ROW_2':
      status = 400;
      message = 'A referenced record does not exist';
      break;
    case 'ER_DATA_TOO_LONG':
      status = 400;
      message = 'A value is too long';
      break;
    case 'ECONNREFUSED':
    case 'PROTOCOL_CONNECTION_LOST':
    case 'ER_ACCESS_DENIED_ERROR':
      status = 503;
      message = 'Database unavailable. Please try again shortly.';
      break;
  }
  if (err instanceof multer.MulterError) {
    status = 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? `File too large (max ${env.maxUploadMb} MB)` : err.message;
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Malformed JSON body';
  }

  if (status >= 500) {
    console.error(err);
    if (env.isProd && status === 500) message = 'Internal server error';
  }
  res.status(status).json({ message, ...(details && { details }) });
};
