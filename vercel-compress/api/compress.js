import { createVercelCompressHandler } from '../lib/compressCore.js';

export const config = {
  api: {
    bodyParser: false,
  },
};

const handler = createVercelCompressHandler();

export default handler;
