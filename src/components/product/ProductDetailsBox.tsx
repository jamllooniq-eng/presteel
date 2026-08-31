import React, { useMemo } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  Check,
  Package,
  Sparkles,
  Sliders,
  HelpCircle,
  Quote,
  Flame,
  Bookmark
} from 'lucide-react';

interface ProductDetailsBoxProps {
  title?: string;
  description?: string;
  features?: string[];
}

interface ParsedItem {
  icon?: string;
  key?: string;
  text: string;
}

interface ParsedSection {
  title?: string;
  type: 'features' | 'specs' | 'box' | 'usage' | 'general';
  items: ParsedItem[];
}

// Common emojis used as bullets
const EMOJI_REGEX = /^([\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F1E0}-\u{1F1FF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{1FA70}-\u{1FAFF}✨🧲📱💳🤎🎁🔥⚡⭐🛡️💎🔋📦💡🏷️🎯🚀🌟🔹🔸▫️▪️📌✅✔️➕])\s*/u;

export const ProductDetailsBox: React.FC<ProductDetailsBoxProps> = ({
  title = '',
  description = '',
  features = [],
}) => {
  // Intelligently parse raw description into intro, structured sections, items, and outro
  const { introText, sections, outroText } = useMemo(() => {
    if (!description && (!features || features.length === 0)) {
      return { introText: '', sections: [], outroText: '' };
    }

    let rawDesc = (description || '').trim();

    // 1. Normalize text: insert line breaks before known section headers if they are glued in a paragraph
    rawDesc = rawDesc.replace(
      /(?:\s|^)(المميزات|أبرز\s*المميزات|مميزات\s*المنتج|الخصائص|المواصفات\s*الفنية|المواصفات\s*الرئيسية|المواصفات|محتويات\s*العلبة|محتويات\s*الصندوق|محتوى\s*العلبة|المرفقات|طريقة\s*الاستخدام|معلومات\s*إضافية)\s*[:：]/gu,
      '\n\n$1:\n'
    );

    // 2. Insert line breaks before emojis when they appear in continuous text (e.g. "المميزات: ✨ نقطة 🧲 نقطة 📱 نقطة")
    rawDesc = rawDesc.replace(
      /([.،!?\s])([\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{1FA70}-\u{1FAFF}✨🧲📱💳🤎🎁🔥⚡⭐🛡️💎🔋📦💡🏷️🎯🚀🌟🔹🔸▫️▪️📌✅✔️])/gu,
      '$1\n$2'
    );

    // 3. Insert line breaks before numbered points (e.g. "1. " or "1- ")
    rawDesc = rawDesc.replace(
      /([.،!?\s])(\d+[\.\-\)]\s+[\u0600-\u06FFa-zA-Z])/gu,
      '$1\n$2'
    );

    // Split into initial blocks
    const lines = rawDesc
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    let extractedIntro = '';
    let extractedOutro = '';
    const parsedSections: ParsedSection[] = [];
    let currentSection: ParsedSection = {
      type: 'features',
      items: [],
    };

    lines.forEach((line) => {
      // Clean leading bullet marks / numbers / dashes
      let cleanLine = line.replace(/^[•\-\*+✔✓\s]+/, '').trim();
      if (!cleanLine) return;

      // Extract leading emoji if any
      let emojiIcon: string | undefined;
      const emojiMatch = cleanLine.match(EMOJI_REGEX);
      if (emojiMatch) {
        emojiIcon = emojiMatch[1];
        cleanLine = cleanLine.slice(emojiMatch[0].length).trim();
      } else {
        // Strip numbered list prefix e.g. "1. " or "1- "
        cleanLine = cleanLine.replace(/^\d+[\.\-\)]\s*/, '').trim();
      }

      // Check for section headers
      if (
        /^(محتويات\s*العلبة|محتويات\s*الصندوق|مرفقات\s*المنتج|محتوى\s*العلبة|المرفقات)/i.test(
          cleanLine
        )
      ) {
        if (currentSection.items.length > 0) {
          parsedSections.push(currentSection);
        }
        currentSection = {
          title: cleanLine.replace(/[:：]/g, '').trim(),
          type: 'box',
          items: [],
        };
        return;
      }

      if (
        /^(المواصفات\s*الفنية|المواصفات|المعايير\s*الفنية|المواصفات\s*الرئيسية|بيانات\s*المنتج)/i.test(
          cleanLine
        )
      ) {
        if (currentSection.items.length > 0) {
          parsedSections.push(currentSection);
        }
        currentSection = {
          title: cleanLine.replace(/[:：]/g, '').trim(),
          type: 'specs',
          items: [],
        };
        return;
      }

      if (
        /^(المميزات|مميزات\s*المنتج|أبرز\s*المميزات|خصائص\s*المنتج|الخصائص)/i.test(
          cleanLine
        )
      ) {
        if (currentSection.items.length > 0) {
          parsedSections.push(currentSection);
        }
        currentSection = {
          title: cleanLine.replace(/[:：]/g, '').trim(),
          type: 'features',
          items: [],
        };
        return;
      }

      if (/^(طريقة\s*الاستخدام|كيفية\s*الاستخدام)/i.test(cleanLine)) {
        if (currentSection.items.length > 0) {
          parsedSections.push(currentSection);
        }
        currentSection = {
          title: cleanLine.replace(/[:：]/g, '').trim(),
          type: 'usage',
          items: [],
        };
        return;
      }

      // If line is long (>120 chars) and has no emoji / bullet, and we haven't set intro yet, or it's a descriptive paragraph
      if (
        parsedSections.length === 0 &&
        currentSection.items.length === 0 &&
        !emojiIcon &&
        cleanLine.length > 80 &&
        !extractedIntro
      ) {
        extractedIntro = cleanLine;
        return;
      }

      // If line is at the end of features, is a concluding punchline (e.g. "محفظة واحدة... تحمل اسمك...")
      if (
        parsedSections.length > 0 || currentSection.items.length >= 3
      ) {
        if (
          !emojiIcon &&
          cleanLine.length > 30 &&
          (cleanLine.includes('...') || cleanLine.includes('…') || cleanLine.startsWith('محفظة') || cleanLine.startsWith('خيارك') || cleanLine.startsWith('الخيار') || cleanLine.startsWith('قطعة')) &&
          !extractedOutro
        ) {
          extractedOutro = cleanLine;
          return;
        }
      }

      // Key-Value pair detection (e.g. "اللون: أسود", "المادة: جلد")
      const colonIndex = cleanLine.indexOf(':');
      if (colonIndex > 1 && colonIndex < 35 && cleanLine.length < 90) {
        const key = cleanLine.slice(0, colonIndex).trim();
        const text = cleanLine.slice(colonIndex + 1).trim();
        currentSection.items.push({ icon: emojiIcon, key, text });
      } else {
        // If line is a sentence ending with period, strip the trailing dot for clean bullet display
        const displayLine = cleanLine.replace(/\.+$/, '').trim();
        currentSection.items.push({ icon: emojiIcon, text: displayLine });
      }
    });

    if (currentSection.items.length > 0) {
      parsedSections.push(currentSection);
    }

    // Merge standalone features from props if not already in parsed sections
    const existingTexts = new Set(
      lines.map((l) => l.toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]/g, ''))
    );
    const extraFeatures = (features || []).filter((f) => {
      const clean = String(f || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9\u0600-\u06FF]/g, '');
      return clean.length > 0 && !existingTexts.has(clean);
    });

    if (extraFeatures.length > 0) {
      parsedSections.push({
        title: 'مميزات إضافية',
        type: 'features',
        items: extraFeatures.map((f) => ({ text: f })),
      });
    }

    return {
      introText: extractedIntro,
      sections: parsedSections,
      outroText: extractedOutro,
    };
  }, [description, features]);

  if (!title && sections.length === 0 && !description && !introText) {
    return null;
  }

  return (
    <div
      id="product-details-box"
      className="rounded-2xl bg-surface border border-warm-border p-4 sm:p-5 shadow-xs space-y-4 text-right"
    >
      {/* 1. Product Title Heading */}
      {title && (
        <div className="space-y-3 pb-3 border-b border-warm-border min-w-0">
          <h1
            id="product-title-heading"
            className="text-base sm:text-xl md:text-2xl font-black text-ink leading-snug tracking-tight break-words"
          >
            {title}
          </h1>

          {/* 2. Trust Badges Row */}
          <div className="grid grid-cols-2 gap-2 pt-0.5">
            <div className="flex items-center justify-center gap-1.5 sm:gap-2 bg-walnut/5 border border-walnut/15 rounded-xl py-2 px-2 sm:px-3 text-center min-w-0">
              <ShieldCheck className="w-4 h-4 text-walnut shrink-0" />
              <span className="text-[11px] sm:text-xs md:text-sm font-bold text-ink truncate">
                منتج أصلي 100%
              </span>
            </div>
            <div className="flex items-center justify-center gap-1.5 sm:gap-2 bg-walnut/5 border border-walnut/15 rounded-xl py-2 px-2 sm:px-3 text-center min-w-0">
              <CheckCircle2 className="w-4 h-4 text-walnut shrink-0" />
              <span className="text-[11px] sm:text-xs md:text-sm font-bold text-ink truncate">
                فحص ومعاينة قبل الدفع
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 2. Intro / Overview Card (if extracted) */}
      {introText && (
        <div className="relative p-3.5 sm:p-4 rounded-xl bg-bone-light border border-warm-border space-y-1.5 shadow-2xs">
          <div className="flex items-center gap-2 text-xs font-black text-walnut">
            <Quote className="w-3.5 h-3.5 text-brass rotate-180 shrink-0" />
            <span>نبذة عن المنتج</span>
          </div>
          <p className="text-xs sm:text-sm leading-relaxed text-ink font-medium break-words">
            {introText}
          </p>
        </div>
      )}

      {/* 3. Section Title Indicator */}
      <div className="flex items-center gap-2 text-xs font-bold text-ink pt-0.5 min-w-0">
        <div className="flex items-center gap-2 text-walnut">
          <span className="w-2.5 h-2.5 rounded-full bg-walnut animate-pulse shrink-0"></span>
          <span className="text-xs sm:text-sm font-bold text-ink truncate">تفاصيل ومواصفات المنتج</span>
        </div>
      </div>

      {/* 4. Structured & High-Readability Product Details */}
      <div className="space-y-4 pt-1 min-w-0">
        {sections.length > 0 ? (
          sections.map((sec, secIdx) => (
            <div key={secIdx} className="space-y-2.5 min-w-0">
              {/* Subsection Header Pill */}
              {sec.title && (
                <div className="flex items-center gap-1.5 text-xs sm:text-sm font-black text-walnut-dark bg-walnut/10 border border-walnut/20 px-3 py-1.5 rounded-xl w-fit max-w-full shadow-2xs">
                  {sec.type === 'box' ? (
                    <Package className="w-4 h-4 text-walnut shrink-0" />
                  ) : sec.type === 'specs' ? (
                    <Sliders className="w-4 h-4 text-walnut shrink-0" />
                  ) : (
                    <Sparkles className="w-4 h-4 text-brass shrink-0" />
                  )}
                  <span className="break-words">{sec.title}</span>
                </div>
              )}

              {/* Box Contents Render */}
              {sec.type === 'box' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-bone-light border border-warm-border p-3 rounded-xl">
                  {sec.items.map((item, iIdx) => (
                    <div
                      key={iIdx}
                      className="flex items-center gap-2 text-xs sm:text-sm font-medium text-ink min-w-0"
                    >
                      <div className="w-5 h-5 rounded-full bg-walnut/10 flex items-center justify-center text-walnut shrink-0">
                        {item.icon ? (
                          <span className="text-xs">{item.icon}</span>
                        ) : (
                          <Package className="w-3 h-3" />
                        )}
                      </div>
                      <span className="leading-snug break-words min-w-0 flex-1">{item.text}</span>
                    </div>
                  ))}
                </div>
              ) : sec.type === 'specs' ? (
                /* Specs Key-Value Table/Grid */
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-bone-light border border-warm-border p-2.5 rounded-xl">
                  {sec.items.map((item, iIdx) => (
                    <div
                      key={iIdx}
                      className="flex items-center justify-between gap-2 bg-surface px-3 py-2 rounded-lg border border-warm-border text-xs sm:text-sm shadow-2xs min-w-0"
                    >
                      {item.key ? (
                        <>
                          <span className="font-bold text-ink-muted shrink-0">
                            {item.key}:
                          </span>
                          <span className="font-semibold text-ink text-left dir-ltr break-words min-w-0">
                            {item.text}
                          </span>
                        </>
                      ) : (
                        <span className="font-medium text-ink break-words min-w-0">{item.text}</span>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                /* Main Features / Points List - Structured, engaging cards */
                <div className="space-y-2 min-w-0">
                  {sec.items.map((item, iIdx) => (
                    <div
                      key={iIdx}
                      className="flex items-start gap-3 p-3 rounded-xl bg-bone-light/80 hover:bg-surface transition-all border border-warm-border text-right min-w-0 shadow-2xs group"
                    >
                      <div className="w-6 h-6 rounded-full bg-surface border border-warm-border group-hover:border-walnut/40 flex items-center justify-center text-walnut shrink-0 mt-0.5 shadow-2xs">
                        {item.icon ? (
                          <span className="text-sm leading-none">{item.icon}</span>
                        ) : (
                          <Check className="w-3.5 h-3.5 stroke-[2.5] text-walnut" />
                        )}
                      </div>
                      <div className="text-xs sm:text-[14px] leading-relaxed text-ink font-medium break-words min-w-0 flex-1">
                        {item.key && (
                          <span className="font-black text-ink ml-1.5">
                            {item.key}:
                          </span>
                        )}
                        <span>{item.text}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
        ) : (
          /* Fallback clean description */
          <div className="text-ink text-xs sm:text-sm leading-relaxed p-3.5 bg-bone-light/70 rounded-xl border border-warm-border break-words">
            {description}
          </div>
        )}
      </div>

      {/* 5. Outro / Concluding Punchline Banner (if extracted) */}
      {outroText && (
        <div className="mt-4 p-3 sm:p-3.5 rounded-xl bg-walnut/5 border border-walnut/20 flex items-center gap-2.5 text-center justify-center">
          <Sparkles className="w-4 h-4 text-brass shrink-0" />
          <p className="text-xs sm:text-sm font-bold text-walnut-dark leading-relaxed">
            {outroText}
          </p>
          <Sparkles className="w-4 h-4 text-brass shrink-0" />
        </div>
      )}
    </div>
  );
};


