import React, { useState, useRef } from "react";
import { createWorker } from "tesseract.js";

const App = () => {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [ocrResult, setOcrResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [selection, setSelection] = useState(null);

  const imgRef = useRef(null);
  const canvasRef = useRef(null);
  const startPos = useRef(null);

  const handleFileChange = (e) => {
    const uploadedFile = e.target.files[0];
    if (uploadedFile) {
      setFile(uploadedFile);
      setPreviewUrl(URL.createObjectURL(uploadedFile));
      setOcrResult("");
      setSelection(null);
    }
  };

  const [isDragging, setIsDragging] = useState(false);

  const handleMouseDown = (e) => {
    if (!imgRef.current) return;
    const rect = imgRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    startPos.current = { x, y };
    setSelection({ x, y, width: 0, height: 0 });
    setIsDragging(true);
  };
  console.log("mouse down", selection)
  
  const handleMouseMove = (e) => {
    if (!isDragging || !startPos.current || !imgRef.current) return;
    const rect = imgRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const newX = Math.min(startPos.current.x, x);
    const newY = Math.min(startPos.current.y, y);
    const width = Math.abs(x - startPos.current.x);
    const height = Math.abs(y - startPos.current.y);

    setSelection({ x: newX, y: newY, width, height });
    console.log(selection)
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    startPos.current = null;
  };


  const runOcr = async () => {
    if (!file || !selection || !imgRef.current) return;
    setLoading(true);

    // Draw cropped region on canvas
    const img = imgRef.current;
    const scale = img.naturalWidth / img.width;
    const sx = selection.x * scale;
    const sy = selection.y * scale;
    const sw = selection.width * scale;
    const sh = selection.height * scale;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    canvas.width = sw;
    canvas.height = sh;
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

    const dataUrl = canvas.toDataURL("image/png");

    const worker = await createWorker("eng");
    const {
      data: { text },
    } = await worker.recognize(dataUrl);
    setOcrResult(text);
    await worker.terminate();
    setLoading(false);
  };

  return (
    <div className="p-6">
      <h1 className="text-xl font-bold mb-4">OCR Demo v1.0</h1>
      <input type="file" accept="image/*" onChange={handleFileChange} />
      {previewUrl && (
        <div className="relative inline-block mt-4">
          <img
            ref={imgRef}
            src="your-image.jpg"
            alt="Selectable"
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            className="select-none"
          />
          {selection && (
            <div
              className="absolute border-2 border-red-500 bg-red-500 bg-opacity-10 pointer-events-none"
              style={{
                left: selection.x,
                top: selection.y,
                width: selection.width,
                height: selection.height,
              }}
            />
          )}
        </div>
      )}
      {selection && (
        <button
          onClick={runOcr}
          disabled={loading}
          className="block mt-4 bg-blue-500 text-white px-4 py-2 rounded"
        >
          {loading ? "Running OCR..." : "Run OCR on Selection"}
        </button>
      )}
      {ocrResult && (
        <div className="mt-4">
          <h2 className="font-semibold">OCR Result:</h2>
          <pre className="bg-gray-100 p-2 rounded">{ocrResult}</pre>
        </div>
      )}
      <canvas ref={canvasRef} className="hidden"></canvas>
    </div>
  );
};

export default App;
