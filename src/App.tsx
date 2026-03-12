import { useState } from 'react';
import { GoogleGenAI, Type } from '@google/genai';
import { ApiKeyGate } from './ApiKeyGate';
import { BannerPreview } from './BannerPreview';
import { Loader2, Image as ImageIcon, Layout, Type as TypeIcon, Link as LinkIcon, Sparkles, AlertCircle, Palette } from 'lucide-react';

const BANNER_SIZES = [
  { name: 'Medium Rectangle', width: 300, height: 250 },
  { name: 'Leaderboard', width: 728, height: 90 },
  { name: 'Wide Skyscraper', width: 160, height: 600 },
  { name: 'Half Page', width: 300, height: 600 },
  { name: 'Large Rectangle', width: 336, height: 280 },
  { name: 'Mobile Leaderboard', width: 320, height: 50 },
  { name: 'Billboard', width: 970, height: 250 },
];

const ASPECT_RATIOS = ['1:1', '2:3', '3:2', '3:4', '4:3', '9:16', '16:9', '21:9'];
const IMAGE_SIZES = ['1K', '2K', '4K'];

function MainApp() {
  const [description, setDescription] = useState('');
  const [url, setUrl] = useState('');
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [imageSize, setImageSize] = useState('1K');
  
  const [headlineColor, setHeadlineColor] = useState('#ffffff');
  const [subheadlineColor, setSubheadlineColor] = useState('#ffffff');
  const [ctaTextColor, setCtaTextColor] = useState('#ffffff');
  const [ctaBgColor, setCtaBgColor] = useState('#2563eb');

  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [adCopy, setAdCopy] = useState<{ headline: string; subheadline: string; cta: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!description) {
      setError('Please enter a product description.');
      return;
    }
    
    setIsGenerating(true);
    setError(null);

    try {
      const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY;
      const ai = new GoogleGenAI({ apiKey });

      // 1. Generate Ad Copy and Image Prompt
      const copyResponse = await ai.models.generateContent({
        model: 'gemini-3.1-pro-preview',
        contents: `You are an expert copywriter and art director.
Product Description: ${description}
URL: ${url}

Generate the following for a banner ad campaign:
1. A highly detailed, descriptive prompt for an AI image generator to create a background image for these ads. The image should have negative space for text overlay. Do not include any text in the image prompt itself.
2. A short, punchy Headline (max 30 characters).
3. A Subheadline (max 50 characters).
4. A Call to Action (CTA) button text (max 15 characters).`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              imagePrompt: { type: Type.STRING },
              headline: { type: Type.STRING },
              subheadline: { type: Type.STRING },
              cta: { type: Type.STRING },
            },
            required: ['imagePrompt', 'headline', 'subheadline', 'cta'],
          }
        }
      });

      const copyData = JSON.parse(copyResponse.text || '{}');
      setAdCopy({
        headline: copyData.headline,
        subheadline: copyData.subheadline,
        cta: copyData.cta,
      });

      // 2. Generate Image
      const imageResponse = await ai.models.generateContent({
        model: 'gemini-3-pro-image-preview',
        contents: {
          parts: [{ text: copyData.imagePrompt }]
        },
        config: {
          imageConfig: {
            aspectRatio: aspectRatio,
            imageSize: imageSize,
          }
        }
      });

      let imageUrl = null;
      for (const part of imageResponse.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          imageUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
          break;
        }
      }

      if (!imageUrl) {
        throw new Error('No image generated');
      }

      setGeneratedImage(imageUrl);

    } catch (err: any) {
      console.error(err);
      if (err.message?.includes('Requested entity was not found')) {
         if (window.aistudio?.openSelectKey) {
           await window.aistudio.openSelectKey();
           setError('API Key session expired. Please select your key again and retry.');
         } else {
           setError(err.message || 'Failed to generate ads');
         }
      } else {
        setError(err.message || 'Failed to generate ads');
      }
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans flex flex-col md:flex-row">
      {/* Sidebar Controls */}
      <div className="w-full md:w-96 bg-white border-r border-gray-200 shadow-sm flex flex-col h-screen sticky top-0 overflow-y-auto">
        <div className="p-6 border-b border-gray-100">
          <div className="flex items-center gap-2 text-blue-600 mb-1">
            <Layout className="w-6 h-6" />
            <h1 className="text-xl font-bold tracking-tight text-gray-900">AdGenius</h1>
          </div>
          <p className="text-sm text-gray-500">Generate standard banner ads instantly.</p>
        </div>

        <div className="p-6 flex-1 flex flex-col gap-6">
          <div className="space-y-4">
            <div>
              <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1.5">
                <TypeIcon size={16} className="text-gray-400" />
                Product Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g., A revolutionary smart coffee mug that keeps your drink at the perfect temperature all day."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none h-32 text-sm"
              />
            </div>

            <div>
              <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1.5">
                <LinkIcon size={16} className="text-gray-400" />
                Target URL (Optional)
              </label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com/product"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm"
              />
            </div>
          </div>

          <div className="h-px bg-gray-100 w-full my-2"></div>

          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
              <ImageIcon size={16} className="text-blue-500" />
              Image Settings
            </h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">Aspect Ratio</label>
                <select
                  value={aspectRatio}
                  onChange={(e) => setAspectRatio(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm bg-white"
                >
                  {ASPECT_RATIOS.map(ratio => (
                    <option key={ratio} value={ratio}>{ratio}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">Image Size</label>
                <select
                  value={imageSize}
                  onChange={(e) => setImageSize(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm bg-white"
                >
                  {IMAGE_SIZES.map(size => (
                    <option key={size} value={size}>{size}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="h-px bg-gray-100 w-full my-2"></div>

          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
              <Palette size={16} className="text-blue-500" />
              Brand Colors
            </h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">Headline</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={headlineColor}
                    onChange={(e) => setHeadlineColor(e.target.value)}
                    className="w-8 h-8 rounded cursor-pointer border-0 p-0"
                  />
                  <span className="text-xs text-gray-500 uppercase">{headlineColor}</span>
                </div>
              </div>
              
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">Subheadline</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={subheadlineColor}
                    onChange={(e) => setSubheadlineColor(e.target.value)}
                    className="w-8 h-8 rounded cursor-pointer border-0 p-0"
                  />
                  <span className="text-xs text-gray-500 uppercase">{subheadlineColor}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">CTA Text</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={ctaTextColor}
                    onChange={(e) => setCtaTextColor(e.target.value)}
                    className="w-8 h-8 rounded cursor-pointer border-0 p-0"
                  />
                  <span className="text-xs text-gray-500 uppercase">{ctaTextColor}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">CTA Background</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={ctaBgColor}
                    onChange={(e) => setCtaBgColor(e.target.value)}
                    className="w-8 h-8 rounded cursor-pointer border-0 p-0"
                  />
                  <span className="text-xs text-gray-500 uppercase">{ctaBgColor}</span>
                </div>
              </div>
            </div>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-100 rounded-lg flex items-start gap-2 text-red-700 text-sm">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <p>{error}</p>
            </div>
          )}

          <button
            onClick={handleGenerate}
            disabled={isGenerating || !description}
            className="mt-auto w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-medium py-3 px-4 rounded-xl transition-colors flex items-center justify-center gap-2 shadow-sm"
          >
            {isGenerating ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Generating Ads...
              </>
            ) : (
              <>
                <Sparkles size={18} />
                Generate Banner Ads
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 p-8 overflow-y-auto bg-[#f8f9fa]">
        {!generatedImage || !adCopy ? (
          <div className="h-full flex flex-col items-center justify-center text-gray-400 max-w-md mx-auto text-center">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-6">
              <Layout size={32} className="text-gray-300" />
            </div>
            <h2 className="text-xl font-medium text-gray-600 mb-2">No Ads Generated Yet</h2>
            <p className="text-sm">Enter a product description and click generate to create a full suite of standard banner ads automatically.</p>
          </div>
        ) : (
          <div className="max-w-6xl mx-auto">
            <div className="mb-8 pb-6 border-b border-gray-200">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Your Banner Ads</h2>
              <p className="text-gray-600">Generated {BANNER_SIZES.length} standard sizes ready for download.</p>
            </div>

            <div className="flex flex-wrap items-start gap-10">
              {BANNER_SIZES.map((size) => (
                <BannerPreview
                  key={size.name}
                  size={size}
                  image={generatedImage!}
                  copy={adCopy!}
                  url={url}
                  colors={{
                    headline: headlineColor,
                    subheadline: subheadlineColor,
                    ctaText: ctaTextColor,
                    ctaBg: ctaBgColor
                  }}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ApiKeyGate>
      <MainApp />
    </ApiKeyGate>
  );
}
