
  import { defineConfig, Plugin } from 'vite';
  import react from '@vitejs/plugin-react-swc';
  import tailwindcss from '@tailwindcss/vite';
  import path from 'path';
  import fs from 'fs';
  import { classifyCivicComplaint, transcribeAndAnalyzeVoiceComplaint } from './server/aiService';

  function viteAiApiPlugin(): Plugin {
    return {
      name: 'vite-ai-api-plugin',
      configureServer(server) {
        // Text complaint classification endpoint
        server.middlewares.use('/api/ai/classify', async (req, res) => {
          if (req.method !== 'POST') {
            res.statusCode = 405;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Method Not Allowed' }));
            return;
          }

          let bodyStr = '';
          req.on('data', (chunk) => {
            bodyStr += chunk;
          });

          req.on('end', async () => {
            try {
              const body = bodyStr ? JSON.parse(bodyStr) : {};
              const { text, district, ward, language } = body;
              if (!text || typeof text !== 'string' || text.trim().length === 0) {
                res.statusCode = 400;
                res.setHeader('Content-Type', 'application/json');
                res.end(
                  JSON.stringify({
                    error: 'Complaint text is required for AI classification.',
                  })
                );
                return;
              }

              const result = await classifyCivicComplaint({
                text,
                district,
                ward,
                language,
              });

              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(result));
            } catch (err: any) {
              console.error('[Vite AI Server Middleware Error]:', err);
              const statusCode = err.message?.includes('GEMINI_API_KEY') ? 503 : 500;
              res.statusCode = statusCode;
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  error:
                    err.message ||
                    'An error occurred while analyzing the complaint with AI.',
                })
              );
            }
          });
        });

        // Voice complaint transcription & multimodal AI analysis endpoint
        server.middlewares.use('/api/ai/voice-complaint', async (req, res) => {
          if (req.method !== 'POST') {
            res.statusCode = 405;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Method Not Allowed' }));
            return;
          }

          let bodyStr = '';
          req.on('data', (chunk) => {
            bodyStr += chunk;
          });

          req.on('end', async () => {
            try {
              const body = bodyStr ? JSON.parse(bodyStr) : {};
              const { audioBase64, audioMimeType, transcriptText, district, ward, language } = body;

              if (!audioBase64 && !transcriptText?.trim()) {
                res.statusCode = 400;
                res.setHeader('Content-Type', 'application/json');
                res.end(
                  JSON.stringify({
                    error: 'Either audio data or transcript text is required for voice complaint analysis.',
                  })
                );
                return;
              }

              const result = await transcribeAndAnalyzeVoiceComplaint({
                audioBase64,
                audioMimeType,
                transcriptText,
                district,
                ward,
                language,
              });

              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(result));
            } catch (err: any) {
              console.error('[Vite AI Voice Middleware Error]:', err);
              const statusCode = err.message?.includes('GEMINI_API_KEY') ? 503 : 500;
              res.statusCode = statusCode;
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  error:
                    err.message ||
                    'An error occurred while analyzing the voice complaint with AI.',
                })
              );
            }
          });
        });
      },
    };
  }

  function getEnvCredentials() {
    let url = process.env.VITE_SUPABASE_URL || '';
    let key = process.env.VITE_SUPABASE_ANON_KEY || '';

    // Check .env / .env.local files if process.env is empty or contains placeholder
    const isPlaceholder = (val: string) => !val || val.includes('your-project-ref') || val.includes('your-anon-key') || val.includes('placeholder');

    ['.env.local', '.env'].forEach((envFile) => {
      const filePath = path.resolve(process.cwd(), envFile);
      if (fs.existsSync(filePath)) {
        try {
          const content = fs.readFileSync(filePath, 'utf8');
          content.split('\n').forEach((line) => {
            const trimmed = line.trim();
            if (trimmed && !trimmed.startsWith('#')) {
              const [k, ...v] = trimmed.split('=');
              const keyName = k.trim();
              const val = v.join('=').trim().replace(/^["']|["']$/g, '');
              if (keyName === 'VITE_SUPABASE_URL' && (isPlaceholder(url) || !url)) {
                url = val;
              }
              if (keyName === 'VITE_SUPABASE_ANON_KEY' && (isPlaceholder(key) || !key)) {
                key = val;
              }
            }
          });
        } catch {
          // ignore
        }
      }
    });

    return { url, key };
  }

  export default defineConfig(() => {
    const { url: supabaseUrl, key: supabaseAnonKey } = getEnvCredentials();

    return {
      plugins: [react(), tailwindcss(), viteAiApiPlugin()],
      define: {
        'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(supabaseUrl),
        'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify(supabaseAnonKey),
      },
      resolve: {
        extensions: ['.js', '.jsx', '.ts', '.tsx', '.json'],
        alias: {
          'vaul@1.1.2': 'vaul',
          'sonner@2.0.3': 'sonner',
          'recharts@2.15.2': 'recharts',
          'react-resizable-panels@2.1.7': 'react-resizable-panels',
          'react-hook-form@7.55.0': 'react-hook-form',
          'react-day-picker@8.10.1': 'react-day-picker',
          'next-themes@0.4.6': 'next-themes',
          'lucide-react@0.487.0': 'lucide-react',
          'input-otp@1.4.2': 'input-otp',
          'embla-carousel-react@8.6.0': 'embla-carousel-react',
          'cmdk@1.1.1': 'cmdk',
          'class-variance-authority@0.7.1': 'class-variance-authority',
          '@radix-ui/react-tooltip@1.1.8': '@radix-ui/react-tooltip',
          '@radix-ui/react-toggle@1.1.2': '@radix-ui/react-toggle',
          '@radix-ui/react-toggle-group@1.1.2': '@radix-ui/react-toggle-group',
          '@radix-ui/react-tabs@1.1.3': '@radix-ui/react-tabs',
          '@radix-ui/react-switch@1.1.3': '@radix-ui/react-switch',
          '@radix-ui/react-slot@1.1.2': '@radix-ui/react-slot',
          '@radix-ui/react-slider@1.2.3': '@radix-ui/react-slider',
          '@radix-ui/react-separator@1.1.2': '@radix-ui/react-separator',
          '@radix-ui/react-select@2.1.6': '@radix-ui/react-select',
          '@radix-ui/react-scroll-area@1.2.3': '@radix-ui/react-scroll-area',
          '@radix-ui/react-radio-group@1.2.3': '@radix-ui/react-radio-group',
          '@radix-ui/react-progress@1.1.2': '@radix-ui/react-progress',
          '@radix-ui/react-popover@1.1.6': '@radix-ui/react-popover',
          '@radix-ui/react-navigation-menu@1.2.5': '@radix-ui/react-navigation-menu',
          '@radix-ui/react-menubar@1.1.6': '@radix-ui/react-menubar',
          '@radix-ui/react-label@2.1.2': '@radix-ui/react-label',
          '@radix-ui/react-hover-card@1.1.6': '@radix-ui/react-hover-card',
          '@radix-ui/react-dropdown-menu@2.1.6': '@radix-ui/react-dropdown-menu',
          '@radix-ui/react-dialog@1.1.6': '@radix-ui/react-dialog',
          '@radix-ui/react-context-menu@2.2.6': '@radix-ui/react-context-menu',
          '@radix-ui/react-collapsible@1.1.3': '@radix-ui/react-collapsible',
          '@radix-ui/react-checkbox@1.1.4': '@radix-ui/react-checkbox',
          '@radix-ui/react-avatar@1.1.3': '@radix-ui/react-avatar',
          '@radix-ui/react-aspect-ratio@1.1.2': '@radix-ui/react-aspect-ratio',
          '@radix-ui/react-alert-dialog@1.1.6': '@radix-ui/react-alert-dialog',
          '@radix-ui/react-accordion@1.2.3': '@radix-ui/react-accordion',
          '@': path.resolve(__dirname, './src'),
        },
      },
      build: {
        target: 'esnext',
      },
      server: {
        host: '0.0.0.0',
        port: 3000,
        allowedHosts: true,
      },
    };
  });