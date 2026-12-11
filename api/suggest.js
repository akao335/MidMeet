import { handleSuggest } from '../server/requestHandler.js';

export default async function handler(req, res) {
  const result = await handleSuggest(req.method, req.body);
  res.status(result.status).json(result.body);
}
