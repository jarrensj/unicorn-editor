export const createSamplePhotoDataUrl = (): string => {
  const canvas = document.createElement("canvas");
  canvas.width = 900;
  canvas.height = 1200;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Failed to create sample photo");
  }

  ctx.fillStyle = "#2a2724";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#f4efe6";
  ctx.beginPath();
  ctx.ellipse(450, 640, 340, 430, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#e7dcc8";
  for (let i = 0; i < 90; i += 1) {
    const angle = (i / 90) * Math.PI * 2;
    const radius = 80 + ((i * 37) % 240);
    ctx.beginPath();
    ctx.arc(450 + Math.cos(angle) * radius * 0.7, 640 + Math.sin(angle) * radius, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#8b3a1d";
  ctx.beginPath();
  ctx.ellipse(450, 430, 210, 92, -0.08, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#c4532a";
  ctx.beginPath();
  ctx.ellipse(450, 418, 190, 70, -0.08, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#6b1d16";
  ctx.beginPath();
  ctx.ellipse(470, 560, 180, 70, 0.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#3f7a32";
  ctx.beginPath();
  ctx.ellipse(280, 700, 90, 54, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(320, 760, 70, 40, 0.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#d8892b";
  ctx.beginPath();
  ctx.ellipse(640, 700, 120, 48, 0.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#c9844a";
  ctx.fillRect(390, 690, 150, 170);
  ctx.fillStyle = "#7a2e22";
  ctx.fillRect(390, 730, 150, 16);
  ctx.fillRect(390, 790, 150, 16);

  return canvas.toDataURL("image/jpeg", 0.92);
};
