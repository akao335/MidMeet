import { handleSearch } from '../server/requestHandler.js';

export default async function handler(req, res) {
  const result = await handleSearch(req.method, req.body);
  res.status(result.status).json(result.body);
}
