import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { db } from '../../src/prisma/db.js';
import { apiRequest, createFixtureTracker, startTestServer } from './helpers.js';

describe('Notifications API integration', () => {
  let baseUrl: string;
  let closeServer: () => Promise<void>;
  const fixtures = createFixtureTracker();

  before(async () => {
    const started = await startTestServer();
    baseUrl = started.baseUrl;
    closeServer = started.close;
  });

  after(async () => {
    await fixtures.cleanup();
    await closeServer();
    await db.close();
  });

  it('lists only own notifications with unread count, supports unreadOnly filter, mark read, mark all read, and delete with ownership enforcement', async () => {
    const ownerA = await fixtures.createTestUser('PET_OWNER', 'notifA');
    const ownerB = await fixtures.createTestUser('PET_OWNER', 'notifB');

    const n1 = await db.orm.public.Notification.create({
      userId: ownerA.user.id,
      type: 'ORDER_PLACED',
      title: 'Order confirmed',
      message: 'Your order is confirmed',
      link: '/owner/dashboard',
      isRead: false,
    });
    const n2 = await db.orm.public.Notification.create({
      userId: ownerA.user.id,
      type: 'ADOPTION_STATUS',
      title: 'Adoption update',
      message: 'Application in review',
      link: '/owner/adoption-requests',
      isRead: false,
    });
    const nOther = await db.orm.public.Notification.create({
      userId: ownerB.user.id,
      type: 'SYSTEM',
      title: 'Private notice',
      message: 'Only for owner B',
      isRead: false,
    });

    // Unauthenticated rejected
    const unauth = await apiRequest(baseUrl, '/api/notifications');
    assert.equal(unauth.status, 401);

    // Owner A lists notifications
    const listRes = await apiRequest(baseUrl, '/api/notifications', {
      token: ownerA.token,
    });
    assert.equal(listRes.status, 200);
    assert.equal(listRes.data.unreadCount, 2);
    assert.equal(listRes.data.notifications.length, 2);
    assert.ok(
      listRes.data.notifications.every((n: any) => n.userId === ownerA.user.id)
    );

    // Mark n1 as read
    const readRes = await apiRequest(baseUrl, `/api/notifications/${n1.id}/read`, {
      method: 'PATCH',
      token: ownerA.token,
    });
    assert.equal(readRes.status, 200);
    assert.equal(readRes.data.notification.isRead, true);
    assert.ok(readRes.data.notification.readAt);

    // unreadOnly filter returns only n2
    const unreadRes = await apiRequest(baseUrl, '/api/notifications?unreadOnly=true', {
      token: ownerA.token,
    });
    assert.equal(unreadRes.status, 200);
    assert.equal(unreadRes.data.unreadCount, 1);
    assert.equal(unreadRes.data.notifications.length, 1);
    assert.equal(unreadRes.data.notifications[0].id, n2.id);

    // Owner A cannot mark or delete Owner B's notification
    const crossRead = await apiRequest(baseUrl, `/api/notifications/${nOther.id}/read`, {
      method: 'PATCH',
      token: ownerA.token,
    });
    assert.equal(crossRead.status, 404);

    const crossDel = await apiRequest(baseUrl, `/api/notifications/${nOther.id}`, {
      method: 'DELETE',
      token: ownerA.token,
    });
    assert.equal(crossDel.status, 404);

    // Mark all read
    const readAllRes = await apiRequest(baseUrl, '/api/notifications/read-all', {
      method: 'PATCH',
      token: ownerA.token,
    });
    assert.equal(readAllRes.status, 200);
    assert.equal(readAllRes.data.updatedCount, 1);

    const afterAll = await apiRequest(baseUrl, '/api/notifications', {
      token: ownerA.token,
    });
    assert.equal(afterAll.data.unreadCount, 0);

    // Delete own notification
    const delRes = await apiRequest(baseUrl, `/api/notifications/${n1.id}`, {
      method: 'DELETE',
      token: ownerA.token,
    });
    assert.equal(delRes.status, 200);

    const afterDel = await apiRequest(baseUrl, '/api/notifications', {
      token: ownerA.token,
    });
    assert.equal(afterDel.data.notifications.length, 1);
  });
});
