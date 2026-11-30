import { expect, test } from '@playwright/test';

test.describe.serial('CivicVoice End-to-End Critical Citizen & Admin Journeys', () => {
  const uniqueEmail = `citizen.e2e.${Date.now()}@example.com`;
  const citizenPassword = 'E2ePassword@2026';
  let createdComplaintId = '';

  test('1 & 7: Citizen registers, logs in, and is blocked from admin portal', async ({ page }) => {
    // Unauthenticated user redirected to /admin/login
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/admin\/login/);

    // Citizen registers
    await page.goto('/register');
    await page.getByLabel('Full Name *').fill('E2E Citizen Priya');
    await page.getByLabel('Email Address *').fill(uniqueEmail);
    await page.getByLabel('Password * (min 8 chars)').fill(citizenPassword);
    await page.getByLabel('Ward (Optional)').fill('Ward 104');
    await page.getByRole('button', { name: 'Create Citizen Account' }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText(/Welcome, E2E Citizen Priya/i)).toBeVisible();

    // Authenticated citizen cannot access /admin
    await page.goto('/admin');
    await expect(page.getByText(/403 — Access Denied/i)).toBeVisible();
  });

  test('2: Citizen reports a pothole by voice, reviews summary, explicitly confirms, and gets ID', async ({
    page,
  }) => {
    // Inject deterministic Web Speech Recognition mock so voice flow executes end-to-end
    await page.addInitScript(() => {
      window.__nextSpeechTranscript = 'There is a deep pothole near Madhapur Metro Pillar 1730';
      class MockSpeechRecognition {
        start() {
          setTimeout(() => {
            if (this.onresult) {
              this.onresult({
                resultIndex: 0,
                results: [
                  Object.assign(
                    [{ transcript: window.__nextSpeechTranscript, confidence: 0.93 }],
                    { isFinal: true }
                  ),
                ],
              });
            }
            if (this.onend) this.onend();
          }, 80);
        }
        stop() {}
        abort() {}
      }
      window.SpeechRecognition = MockSpeechRecognition;
    });

    await page.goto('/login');
    await page.getByLabel('Email Address').fill(uniqueEmail);
    await page.getByLabel('Password').fill(citizenPassword);
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    // Tap microphone CTA -> accept privacy consent -> capture speech
    await page.getByRole('button', { name: /Tap to Speak/i }).click();
    await expect(page.getByText(/Microphone Permission & Privacy Notice/i)).toBeVisible();
    await page.getByRole('button', { name: /Enable Microphone & Speak/i }).click();

    // Explicit confirmation card appears (must NOT auto-submit)
    await expect(page.getByRole('button', { name: /Confirm & Submit Complaint/i })).toBeVisible();
    await page.getByRole('button', { name: /Confirm & Submit Complaint/i }).click();

    // Captures unique complaint ID
    const banner = page.getByText(/Complaint Submitted: CV-\d{4}-\d{5}/);
    await expect(banner).toBeVisible();
    const bannerText = await banner.textContent();
    const match = bannerText.match(/CV-\d{4}-\d{5}/);
    expect(match).not.toBeNull();
    createdComplaintId = match[0];
  });

  test('3 & 4: Complaint appears in admin dashboard; admin assigns and resolves it', async ({
    page,
  }) => {
    expect(createdComplaintId).toMatch(/^CV-\d{4}-\d{5}$/);

    await page.goto('/admin/login');
    await page.getByRole('button', { name: 'Fill Super Admin' }).click();
    await page.getByRole('button', { name: 'Sign In' }).click();

    await expect(page).toHaveURL(/\/admin$/);
    await page.getByRole('link', { name: 'Complaints Queue' }).click();
    await expect(page.getByText(createdComplaintId)).toBeVisible();

    // Open complaint triage page
    await page.goto(`/admin/complaints/${createdComplaintId}`);
    await expect(
      page.getByRole('heading', { name: /Madhapur Metro Pillar 1730/i })
    ).toBeVisible();

    // Assign department and staff
    await page.getByRole('button', { name: 'Save Assignment' }).click();
    await expect(page.getByText(/Complaint assigned and citizen notified/i)).toBeVisible();

    // Update status: Assigned -> In Progress -> Resolved
    await page.locator('#next-status').selectOption('In Progress');
    await page.getByRole('button', { name: /Update Status to In Progress/i }).click();
    await expect(page.getByText(/Complaint updated to In Progress/i)).toBeVisible();

    await page.locator('#next-status').selectOption('Resolved');
    await page.locator('#res-notes').fill('Asphalt patchwork completed and inspected.');
    await page.getByRole('button', { name: /Update Status to Resolved/i }).click();
    await expect(page.getByText(/Complaint updated to Resolved/i)).toBeVisible();
  });

  test('5: Citizen tracks updated Resolved status by voice and sees notification', async ({ page }) => {
    await page.addInitScript((cid) => {
      window.__trackText = `Track complaint ${cid}`;
      class MockSpeechRecognition {
        start() {
          setTimeout(() => {
            if (this.onresult) {
              this.onresult({
                resultIndex: 0,
                results: [Object.assign([{ transcript: window.__trackText, confidence: 0.94 }], { isFinal: true })],
              });
            }
            if (this.onend) this.onend();
          }, 80);
        }
        stop() {}
        abort() {}
      }
      window.SpeechRecognition = MockSpeechRecognition;
    }, createdComplaintId);

    await page.goto('/login');
    await page.getByLabel('Email Address').fill(uniqueEmail);
    await page.getByLabel('Password').fill(citizenPassword);
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    await page.getByRole('button', { name: /Tap to Speak/i }).click();
    await page.getByRole('button', { name: /Enable Microphone & Speak/i }).click();

    await expect(
      page.getByText(new RegExp(`Complaint ${createdComplaintId} is currently Resolved`, 'i'))
    ).toBeVisible();
  });

  test('6: All other five civic service modules render real data and work cleanly', async ({
    page,
  }) => {
    // Water Services
    await page.goto('/services/water');
    await expect(page.getByText(/HMWSSB Supply Roster/i).first()).toBeVisible();

    // Sanitation
    await page.goto('/services/sanitation');
    await expect(page.getByText(/Service Module 3 — Sanitation/i)).toBeVisible();

    // Streetlights
    await page.goto('/services/streetlights');
    await expect(page.getByText(/Service Module 4 — Streetlights/i)).toBeVisible();

    // Public Transport
    await page.goto('/services/transport');
    await expect(page.getByText(/Secunderabad — Kondapur Metro Express/i)).toBeVisible();
    await page.getByLabel('Origin Stop').fill('Nowhere');
    await page.getByRole('button', { name: 'Find Routes' }).click();
    await expect(page.getByText(/No matching verified routes found/i)).toBeVisible();

    // Public Facilities
    await page.goto('/services/facilities');
    await expect(page.getByText(/Shilparamam Public E-Toilet/i)).toBeVisible();
  });
});
