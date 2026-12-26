/** @file Password change through the real API and database. */
import request from 'supertest';
import { expect, it } from 'vitest';
import { app } from '../../src/app.js';

it('replaces the password and logs out other devices only', async () => {
  const laptop = request.agent(app);
  const phone = request.agent(app);
  const email = 'p@test.com';
  await laptop.post('/api/auth/register')
    .send({ username: 'player', email, password: 'password123' }).expect(201);
  await phone.post('/api/auth/login').send({ identifier: email, password: 'password123' }).expect(200);

  await laptop.put('/api/auth/password')
    .send({ currentPassword: 'password123', newPassword: 'new-password1' }).expect(204);

  await laptop.get('/api/auth/me').expect(200);
  await phone.get('/api/auth/me').expect(401);
  await phone.post('/api/auth/login').send({ identifier: email, password: 'password123' }).expect(401);
  const res = await phone.post('/api/auth/login').send({ identifier: email, password: 'new-password1' });
  expect(res.status).toBe(200);
});
