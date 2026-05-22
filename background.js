const jsQR = require("jsqr");

const MENU_COPY_ID = "scan-qr-copy";
const MENU_OPEN_ID = "scan-qr-open";
const NOTIFICATION_ICON = "icon.svg";

browser.runtime.onInstalled.addListener(setupMenus);
browser.runtime.onStartup.addListener(setupMenus);
setupMenus();

async function setupMenus() {
  await browser.contextMenus.removeAll();
  browser.contextMenus.create({
    id: MENU_COPY_ID,
    title: "扫描QR并复制",
    contexts: ["image"],
  });
  browser.contextMenus.create({
    id: MENU_OPEN_ID,
    title: "扫描QR并打开网站",
    contexts: ["image"],
  });
}

browser.contextMenus.onClicked.addListener(async (info) => {
  if (!info.srcUrl) {
    await notify("QR 扫描失败", "未找到图片地址。");
    return;
  }

  try {
    const decodedText = await decodeQrFromImageUrl(info.srcUrl);
    if (info.menuItemId === MENU_COPY_ID) {
      await copyText(decodedText);
      await notify("已复制 QR 内容", decodedText);
      return;
    }

    if (info.menuItemId === MENU_OPEN_ID) {
      const targetUrl = normalizeToHttpUrl(decodedText);
      if (!targetUrl) {
        throw new Error("二维码内容不是可打开的网站地址。");
      }

      await browser.tabs.create({ url: targetUrl });
      await notify("已打开网站", targetUrl);
    }
  } catch (error) {
    await notify("QR 扫描失败", getErrorMessage(error));
  }
});

async function decodeQrFromImageUrl(imageUrl) {
  const response = await fetch(imageUrl, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`无法读取图片：HTTP ${response.status}`);
  }

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);

  try {
    const image = await loadImage(objectUrl);
    return decodeQrFromImage(image);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("图片加载失败。"));
    image.src = src;
  });
}

function decodeQrFromImage(image) {
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;

  if (!width || !height) {
    throw new Error("图片尺寸无效。");
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) {
    throw new Error("无法创建画布上下文。");
  }

  context.drawImage(image, 0, 0, width, height);
  const imageData = context.getImageData(0, 0, width, height);
  const qrCode = jsQR(imageData.data, imageData.width, imageData.height, {
    inversionAttempts: "attemptBoth",
  });

  if (!qrCode) {
    throw new Error("未识别到 QR 码。");
  }

  return qrCode.data.trim();
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return;
  } catch (error) {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();

    const copied = document.execCommand("copy");
    textarea.remove();

    if (!copied) {
      throw new Error("复制失败。");
    }
  }
}

function normalizeToHttpUrl(text) {
  try {
    const url = new URL(text);
    if (url.protocol === "http:" || url.protocol === "https:") {
      return url.href;
    }
    return null;
  } catch (error) {
    if (/^[\w.-]+\.[a-z]{2,}(?:[/?#].*)?$/i.test(text)) {
      return `https://${text}`;
    }
    return null;
  }
}

async function notify(title, message) {
  await browser.notifications.create({
    type: "basic",
    iconUrl: browser.runtime.getURL(NOTIFICATION_ICON),
    title,
    message,
  });
}

function getErrorMessage(error) {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return String(error);
}
