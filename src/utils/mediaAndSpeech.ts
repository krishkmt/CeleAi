import type { AppLanguage, ImageAttachment } from "../types/chat";

const MAX_IMAGE_DIM = 1600;
const JPEG_QUALITY = 0.85;

export async function processImageFile(file: File): Promise<ImageAttachment> {
  const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  const rawType = file.type || "image/jpeg";

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read image file."));
      }
    };
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });

  // Compress/resize large photos via canvas so mobile camera photos upload fast
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Invalid image."));
      el.src = dataUrl;
    });

    const needsResize =
      img.width > MAX_IMAGE_DIM ||
      img.height > MAX_IMAGE_DIM ||
      file.size > 1_400_000 ||
      !allowedTypes.includes(rawType);

    if (!needsResize) {
      const base64 = dataUrl.split(",")[1] || "";
      return {
        mimeType: rawType,
        data: base64,
        dataUrl,
        name: file.name,
      };
    }

    const scale = Math.min(1, MAX_IMAGE_DIM / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      const base64 = dataUrl.split(",")[1] || "";
      return { mimeType: rawType, data: base64, dataUrl, name: file.name };
    }
    ctx.drawImage(img, 0, 0, width, height);

    const outMime = rawType === "image/png" && file.size < 900_000 ? "image/png" : "image/jpeg";
    const outDataUrl = canvas.toDataURL(outMime, JPEG_QUALITY);
    const outBase64 = outDataUrl.split(",")[1] || "";

    return {
      mimeType: outMime,
      data: outBase64,
      dataUrl: outDataUrl,
      name: file.name,
    };
  } catch {
    const base64 = dataUrl.split(",")[1] || "";
    return {
      mimeType: allowedTypes.includes(rawType) ? rawType : "image/jpeg",
      data: base64,
      dataUrl,
      name: file.name,
    };
  }
}

function cleanLatexMathForSpeech(input: string): string {
  return input
    .replace(/\\\[([\s\S]*?)\\\]/g, " $1 ")
    .replace(/\\\(([\s\S]*?)\\\)/g, " $1 ")
    .replace(/\$\$([\s\S]*?)\$\$/g, " $1 ")
    .replace(/\$([^$\n]+)\$/g, " $1 ")
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, "$1 over $2")
    .replace(/\\sqrt\{([^{}]+)\}/g, "square root of $1")
    .replace(/\\times/g, " times ")
    .replace(/\\cdot/g, " times ")
    .replace(/\\div/g, " divided by ")
    .replace(/\\pm/g, " plus or minus ")
    .replace(/\\neq/g, " not equal to ")
    .replace(/\\leq/g, " less than or equal to ")
    .replace(/\\geq/g, " greater than or equal to ")
    .replace(/\\approx/g, " approximately ")
    .replace(/\\pi/g, " pi ")
    .replace(/\\theta/g, " theta ")
    .replace(/\\alpha/g, " alpha ")
    .replace(/\\beta/g, " beta ")
    .replace(/\\gamma/g, " gamma ")
    .replace(/\\infty/g, " infinity ")
    .replace(/\^2\b/g, " squared")
    .replace(/\^3\b/g, " cubed")
    .replace(/\^\{([^{}]+)\}/g, " to the power of $1")
    .replace(/_\{([^{}]+)\}/g, " $1")
    .replace(/\\(?:text|mathrm|mathbf)\{([^{}]+)\}/g, "$1")
    .replace(/\\[a-zA-Z]+/g, " ")
    .replace(/[{}]/g, "");
}

export function cleanMarkdownForSpeech(markdown: string): string {
  const withoutCode = markdown
    .replace(/```[\s\S]*?```/g, " Code example included. ")
    .replace(/`([^`]+)`/g, "$1");

  return cleanLatexMathForSpeech(withoutCode)
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/(\*\*|__)(.*?)\1/g, "$2")
    .replace(/(\*|_)(.*?)\1/g, "$2")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*>\s?/gm, "")
    .replace(/\n{2,}/g, ". ")
    .replace(/\n/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function getSpeechLangCode(language: AppLanguage): string {
  if (language === "hindi") return "hi-IN";
  if (language === "hinglish") return "en-IN";
  return "en-US";
}

export function getRecognitionLangCode(language: AppLanguage): string {
  if (language === "hindi" || language === "hinglish") return "hi-IN";
  return "en-US";
}
