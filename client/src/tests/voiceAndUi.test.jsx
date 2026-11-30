import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ComplaintForm } from '../components/complaints/ComplaintForm.jsx';
import { VoiceAssistant } from '../components/voice/VoiceAssistant.jsx';
import { AuthProvider } from '../context/AuthContext.jsx';
import { LanguageProvider } from '../context/LanguageContext.jsx';
import { NotificationProvider } from '../context/NotificationContext.jsx';
import { LandingPage } from '../pages/LandingPage.jsx';

function renderWithProviders(ui) {
  return render(
    <MemoryRouter>
      <LanguageProvider>
        <AuthProvider>
          <NotificationProvider>{ui}</NotificationProvider>
        </AuthProvider>
      </LanguageProvider>
    </MemoryRouter>
  );
}

describe('CivicVoice Frontend Voice States, Language Switching, Forms & Accessibility', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();

    global.fetch = vi.fn(async (url, opts) => {
      const path = String(url);
      if (path.includes('/auth/me')) {
        return {
          ok: false,
          status: 401,
          json: async () => ({ success: false, error: { code: 'UNAUTHORIZED', message: 'Not logged in' } }),
        };
      }
      if (path.includes('/voice/capabilities')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            success: true,
            data: {
              ai: { geminiConfigured: false, provider: 'rule-fallback' },
              speech: { cloudConfigured: false, provider: 'none' },
            },
          }),
        };
      }
      if (path.includes('/voice/process') && opts?.method === 'POST') {
        const body = JSON.parse(opts.body);
        if (body.transcript.includes('unclear')) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              success: true,
              data: {
                provider: 'confidence-gate',
                lowConfidence: true,
                result: {
                  intent: 'UNKNOWN',
                  category: 'UNKNOWN',
                  description: body.transcript,
                  extractedEntities: {},
                  missingFields: ['clear_transcript'],
                  language: body.language,
                  confidence: 0.3,
                  requiresConfirmation: false,
                  followUpQuestion: 'Could not hear clearly',
                  spokenResponse: 'I could not hear that clearly. Could you please repeat or edit the text below?',
                },
              },
            }),
          };
        }
          if (body.transcript.includes('garbage')) {
            return {
              ok: true,
              status: 200,
              json: async () => ({
                success: true,
                data: {
                  provider: 'rule-fallback',
                  lowConfidence: false,
                  result: {
                    intent: 'OVERFLOWING_BIN',
                    category: 'SANITATION',
                    description: body.transcript,
                    extractedEntities: { locationText: 'Ameerpet Market' },
                    missingFields: [],
                    language: body.language,
                    confidence: 0.91,
                    requiresConfirmation: true,
                    followUpQuestion: null,
                    spokenResponse: 'Prepared sanitation report for Ameerpet Market.',
                  },
                },
              }),
            };
          }
          return {
          ok: true,
          status: 200,
          json: async () => ({
            success: true,
            data: {
              provider: 'rule-fallback',
              lowConfidence: false,
              result: {
                intent: 'ROAD_POTHOLE',
                category: 'ROAD',
                description: body.transcript,
                extractedEntities: { locationText: 'Madhapur Metro' },
                missingFields: [],
                language: body.language,
                confidence: 0.9,
                requiresConfirmation: true,
                followUpQuestion: null,
                spokenResponse: 'I prepared a pothole report near Madhapur Metro. Please confirm before submitting.',
              },
            },
          }),
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({ success: true, data: {} }),
      };
    });
  });

  it('switches UI and voice labels cleanly across Telugu, Hindi, and English', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LandingPage />);

    expect(screen.getByText('Speak Your Problem. Shape Your City.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'తెలుగు' }));
    expect(screen.getByText('మీ సమస్యను చెప్పండి. మీ నగరాన్ని తీర్చిదిద్దండి.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'हिन्दी' }));
    expect(screen.getByText('अपनी समस्या बोलें। अपना शहर संवारें।')).toBeInTheDocument();
  });

  it('handles missing browser speech gracefully, shows mic consent before listening, and requires explicit confirmation', async () => {
    const user = userEvent.setup();
    delete window.SpeechRecognition;
    delete window.webkitSpeechRecognition;

    renderWithProviders(<VoiceAssistant />);

    await waitFor(() => {
      expect(screen.getByText(/Browser Voice Unavailable/i)).toBeInTheDocument();
    });

    // Clicking Speak triggers explicit privacy consent notice first
    await user.click(screen.getByRole('button', { name: /Tap to Speak/i }));
    expect(screen.getByText(/Microphone Permission & Privacy Notice/i)).toBeInTheDocument();

    // Typed fallback processes request and stops at Confirm screen (never auto-submits)
    const input = screen.getByLabelText(/Type or edit your request/i);
    await user.type(input, 'Deep pothole near Madhapur Metro');
    await user.click(screen.getByRole('button', { name: /Process Request/i }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Confirm & Submit Complaint/i })).toBeInTheDocument();
    });
  });

  it('shows retry & edit prompt on low-confidence response and validates manual form auth requirement', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <>
        <VoiceAssistant />
        <ComplaintForm defaultCategory="WATER" />
      </>
    );

    const input = screen.getByLabelText(/Type or edit your request/i);
    await user.type(input, 'unclear audio snippet');
    await user.click(screen.getByRole('button', { name: /Process Request/i }));

    await waitFor(() => {
      expect(screen.getByText(/Could not hear clearly/i)).toBeInTheDocument();
    });

    expect(screen.getByText(/Sign in required to submit/i)).toBeInTheDocument();
  });

  it('captures speech in ComplaintForm, displays recognized text, and auto-detects category and description', async () => {
    const user = userEvent.setup();
    let capturedLang = '';

    class MockSpeechRecognition {
      start() {
        capturedLang = this.lang;
        this.onstart?.();
        setTimeout(() => {
          this.onresult?.({
            resultIndex: 0,
            results: [
              Object.assign(
                [{ transcript: 'Overflowing garbage bin near Ameerpet Market', confidence: 0.92 }],
                { isFinal: true }
              ),
            ],
          });
          this.onend?.();
        }, 10);
      }
      stop() {}
      abort() {}
    }
    window.SpeechRecognition = MockSpeechRecognition;

    renderWithProviders(<ComplaintForm defaultCategory="ROAD" />);

    await user.selectOptions(screen.getByLabelText('Form voice language'), 'te-IN');
    await user.click(screen.getByRole('button', { name: /Speak to Auto-Fill Form/i }));
    await user.click(screen.getByRole('button', { name: /మైక్రోఫోన్ అనుమతించి మాట్లాడండి/i }));

    await waitFor(() => {
      expect(screen.getByTestId('form-voice-status')).toHaveTextContent('Speech recognized');
    });

    expect(capturedLang).toBe('te-IN');
    expect(screen.getByLabelText('Service Category')).toHaveValue('SANITATION');
    expect(screen.getByLabelText(/Detailed Description/i)).toHaveValue(
      'Overflowing garbage bin near Ameerpet Market'
    );
    expect(screen.getByLabelText(/Address \/ Nearby Landmark/i)).toHaveValue('Ameerpet Market');

    delete window.SpeechRecognition;
  });

  it('shows Recognition failed state cleanly when microphone permission is denied', async () => {
    const user = userEvent.setup();

    class DeniedSpeechRecognition {
      start() {
        this.onstart?.();
        setTimeout(() => {
          this.onerror?.({ error: 'not-allowed' });
          this.onend?.();
        }, 10);
      }
      stop() {}
      abort() {}
    }
    window.SpeechRecognition = DeniedSpeechRecognition;

    renderWithProviders(<ComplaintForm defaultCategory="ROAD" />);

    await user.click(screen.getByRole('button', { name: /Speak to Auto-Fill Form/i }));
    await user.click(screen.getByRole('button', { name: /Enable Microphone & Speak/i }));

    await waitFor(() => {
      expect(screen.getByTestId('form-voice-status')).toHaveTextContent('Recognition failed');
      expect(screen.getByText(/Microphone permission was denied/i)).toBeInTheDocument();
    });

    // Manual description field remains editable and functional
    await user.type(screen.getByLabelText(/Detailed Description/i), 'Manual fallback complaint text');
    expect(screen.getByLabelText(/Detailed Description/i)).toHaveValue('Manual fallback complaint text');

    delete window.SpeechRecognition;
  });
});
