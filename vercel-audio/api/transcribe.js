import { createVercelAudioHandler } from '../lib/audioCore.js';

export const config = {
  api: {
    bodyParser: false,
  },
};

const handler = createVercelAudioHandler();

export default handler;
