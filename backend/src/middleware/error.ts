import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { HttpError } from '../errors';

interface BodyParserError {
  status: number;
  type: string;
}

const isBodyParserError = (err: unknown): err is BodyParserError =>
  typeof err === 'object' && err !== null && 'status' in err && 'type' in err;

const bodyParserMessage = (type: string) => {
  if (type === 'entity.too.large') return 'Request body is too large';
  if (type === 'entity.parse.failed') return 'Malformed JSON body';
  return 'Invalid request body';
};

export const errorHandler = (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, details: err.details });
  }
  if (err instanceof ZodError) {
    const message = err.issues.map((issue) => `${issue.path.join('.') || 'body'}: ${issue.message}`).join('; ');
    return res.status(400).json({ error: message });
  }
  if (isBodyParserError(err)) {
    return res.status(err.status).json({ error: bodyParserMessage(err.type) });
  }
  if (err instanceof SyntaxError) {
    return res.status(400).json({ error: 'Malformed JSON body' });
  }
  console.error(err);
  return res.status(500).json({ error: 'Internal server error' });
};
