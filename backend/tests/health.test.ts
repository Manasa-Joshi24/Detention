import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { app } from '../src/app';
import { errorHandler, validateRequest } from '../src/middleware';
import { sendSuccess } from '../src/utils';

describe('Backend Health & Error Handling', () => {
  describe('GET /api/health', () => {
    it('returns 200 with success: true and backend status fields', async () => {
      const response = await request(app).get('/api/health');

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        success: true,
        data: {
          status: 'ok',
          service: 'detention-backend',
        },
      });

      const { data } = response.body;
      expect(typeof data.environment).toBe('string');
      expect(data.environment.length).toBeGreaterThan(0);
      expect(typeof data.version).toBe('string');
      expect(data.version.length).toBeGreaterThan(0);
      expect(typeof data.uptimeSeconds).toBe('number');
      expect(data.uptimeSeconds).toBeGreaterThanOrEqual(0);
      expect(typeof data.timestamp).toBe('string');
      expect(Number.isNaN(Date.parse(data.timestamp))).toBe(false);
    });
  });

  describe('Unknown routes (404)', () => {
    it('returns 404 ROUTE_NOT_FOUND for GET /api/does-not-exist', async () => {
      const response = await request(app).get('/api/does-not-exist');

      expect(response.status).toBe(404);
      expect(response.body).toEqual({
        success: false,
        error: {
          code: 'ROUTE_NOT_FOUND',
          message: expect.any(String),
        },
      });
    });

    it('returns 404 ROUTE_NOT_FOUND for GET /unknown', async () => {
      const response = await request(app).get('/unknown');

      expect(response.status).toBe(404);
      expect(response.body).toEqual({
        success: false,
        error: {
          code: 'ROUTE_NOT_FOUND',
          message: expect.any(String),
        },
      });
    });
  });

  describe('Error handling & validateRequest middleware', () => {
    it('returns 400 INVALID_JSON with ApiErrorResponse for malformed JSON body', async () => {
      const response = await request(app)
        .post('/api/health')
        .set('Content-Type', 'application/json')
        .send('{"malformed": ');

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        success: false,
        error: {
          code: 'INVALID_JSON',
          message: expect.any(String),
        },
      });
    });

    it('rejects invalid payload with 400 VALIDATION_ERROR via validateRequest middleware', async () => {
      const testApp = express();
      testApp.use(express.json());
      testApp.post(
        '/test-validate',
        validateRequest({
          body: z.object({
            nickname: z.string().min(2),
            level: z.number().int().min(1).max(4),
          }),
        }),
        (req, res) => {
          sendSuccess(res, req.body, 200);
        },
      );
      testApp.use(errorHandler);

      const invalidResponse = await request(testApp)
        .post('/test-validate')
        .send({ nickname: 'A', level: 9 });

      expect(invalidResponse.status).toBe(400);
      expect(invalidResponse.body).toMatchObject({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Request validation failed',
        },
      });
      expect(Array.isArray(invalidResponse.body.error.details)).toBe(true);
      expect(invalidResponse.body.error.details.length).toBeGreaterThanOrEqual(2);

      const validResponse = await request(testApp)
        .post('/test-validate')
        .send({ nickname: 'Maya', level: 1 });

      expect(validResponse.status).toBe(200);
      expect(validResponse.body).toEqual({
        success: true,
        data: { nickname: 'Maya', level: 1 },
      });
    });
  });
});
