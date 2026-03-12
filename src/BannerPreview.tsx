import { useRef } from 'react';
import { Download } from 'lucide-react';
import html2canvas from 'html2canvas';
import { motion } from 'motion/react';

interface BannerSize {
  name: string;
  width: number;
  height: number;
}

interface AdCopy {
  headline: string;
  subheadline: string;
  cta: string;
}

interface BannerPreviewProps {
  key?: string;
  size: BannerSize;
  image: string;
  copy: AdCopy;
  url: string;
  colors: {
    headline: string;
    subheadline: string;
    ctaText: string;
    ctaBg: string;
  };
}

export function BannerPreview({ size, image, copy, url, colors }: BannerPreviewProps) {
  const bannerRef = useRef<HTMLDivElement>(null);

  const handleDownload = async () => {
    if (!bannerRef.current) return;
    try {
      const canvas = await html2canvas(bannerRef.current, { 
        useCORS: true, 
        scale: 2,
        backgroundColor: null
      });
      const link = document.createElement('a');
      link.download = `banner-${size.width}x${size.height}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (err) {
      console.error('Failed to download banner:', err);
    }
  };

  // Determine layout based on aspect ratio of the banner
  const isHorizontal = size.width > size.height * 1.5;
  const isVertical = size.height > size.width * 1.5;
  const isSmall = size.width < 200 || size.height < 100;

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col gap-2 items-start"
    >
      <div className="flex items-center justify-between w-full" style={{ maxWidth: size.width }}>
        <span className="text-xs font-medium text-gray-500">{size.name} ({size.width}x{size.height})</span>
        <button 
          onClick={handleDownload} 
          className="p-1 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
          title="Download Banner"
        >
          <Download size={14} />
        </button>
      </div>
      
      <div className="overflow-hidden border border-gray-200 rounded-sm shadow-sm bg-white relative group shrink-0">
        <div 
          ref={bannerRef} 
          className="relative overflow-hidden bg-white flex" 
          style={{ width: size.width, height: size.height }}
        >
          {/* Background Image */}
          <img 
            src={image} 
            alt="Background" 
            className="absolute inset-0 w-full h-full object-cover" 
            crossOrigin="anonymous" 
          />
          
          {/* Overlay Gradient for text readability */}
          <div className={`absolute inset-0 bg-gradient-to-${isHorizontal ? 'r' : 't'} from-black/90 via-black/50 to-transparent`} />

          {/* Content */}
          <div className={`relative z-10 flex ${isHorizontal ? 'flex-row items-center justify-between px-6 py-2' : 'flex-col justify-end p-4'} w-full h-full text-white`}>
            <div className={`flex flex-col ${isHorizontal ? 'max-w-[60%]' : 'mb-4'}`}>
              <h3 
                className="font-bold leading-tight" 
                style={{ 
                  fontSize: Math.max(12, Math.min(size.width, size.height) * (isSmall ? 0.12 : 0.08)),
                  color: colors.headline
                }}
              >
                {copy.headline}
              </h3>
              {!isSmall && size.height >= 90 && size.width >= 160 && (
                <p 
                  className="opacity-90 mt-1.5 font-medium" 
                  style={{ 
                    fontSize: Math.max(10, Math.min(size.width, size.height) * 0.05),
                    color: colors.subheadline
                  }}
                >
                  {copy.subheadline}
                </p>
              )}
            </div>
            <div className={`${isHorizontal ? 'shrink-0' : 'w-full'}`}>
              <div 
                className="font-bold rounded text-center px-4 py-2 shadow-lg tracking-wide uppercase" 
                style={{ 
                  fontSize: Math.max(9, Math.min(size.width, size.height) * (isSmall ? 0.08 : 0.05)),
                  color: colors.ctaText,
                  backgroundColor: colors.ctaBg
                }}
              >
                {copy.cta}
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
