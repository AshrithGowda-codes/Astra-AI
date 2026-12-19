"use client"

import React, { useState, useRef, useEffect } from "react"
import { DashboardLayout } from "@/components/layout/DashboardLayout"
import { useAuthStore } from "@/store/auth"
import { Button } from "@/components/ui/Button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card"
import { UploadCloud, AlertTriangle, CheckCircle, Leaf, ShieldAlert, Check, Camera, RefreshCw, X } from "lucide-react"
import Image from "next/image"
import { fetchApi, API_URL } from "@/lib/api"

export default function DiseaseDetectionPage() {
  const { token } = useAuthStore()
  const [cropType, setCropType] = useState("Arecanut")
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [isScanning, setIsScanning] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [treatmentInfo, setTreatmentInfo] = useState<any>(null)
  const [error, setError] = useState("")
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [lang, setLang] = useState<"en" | "kn">("en")

  // Camera capture states
  const [isCameraActive, setIsCameraActive] = useState(false)
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null)
  const [cameraError, setCameraError] = useState("")
  const videoRef = useRef<HTMLVideoElement>(null)

  // Clean up camera stream on unmount or when camera deactivated
  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop())
      }
    }
  }, [cameraStream])

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop())
      setCameraStream(null)
    }
    setIsCameraActive(false)
    setCameraError("")
  }

  const startCamera = async () => {
    setError("")
    setCameraError("")

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError("Camera access is not supported by your browser or connection is not secure (HTTPS required).")
      return
    }

    try {
      // Prefer rear environment camera on mobile devices
      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      }

      const stream = await navigator.mediaDevices.getUserMedia(constraints)
      setCameraStream(stream)
      setIsCameraActive(true)
      
      // Delay assigning srcObject to videoRef until next render tick
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          videoRef.current.play().catch(e => console.error("Video play error:", e))
        }
      }, 100)
    } catch (err: any) {
      console.error("Camera access error:", err)
      if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
        setCameraError("Camera permission was denied. Please allow camera access in browser settings.")
      } else if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
        setCameraError("No camera device was found on this system.")
      } else {
        setCameraError("Unable to access camera: " + (err.message || "Unknown error"))
      }
      setIsCameraActive(false)
    }
  }

  const captureCameraPhoto = () => {
    if (!videoRef.current) return
    const video = videoRef.current
    const canvas = document.createElement("canvas")
    canvas.width = video.videoWidth || 640
    canvas.height = video.videoHeight || 480
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
    canvas.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], `camera_capture_${Date.now()}.jpg`, { type: "image/jpeg" })
        setSelectedFile(file)
        setPreviewUrl(URL.createObjectURL(file))
        setResult(null)
        setTreatmentInfo(null)
        setError("")
        stopCamera()
      }
    }, "image/jpeg", 0.9)
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0]
      if (!file.type.startsWith("image/")) {
        setError("Please upload a valid image file (JPEG, PNG).")
        return
      }
      if (file.size > 5 * 1024 * 1024) {
        setError("Image is too large. Maximum size is 5MB.")
        return
      }
      setSelectedFile(file)
      setPreviewUrl(URL.createObjectURL(file))
      setResult(null)
      setTreatmentInfo(null)
      setError("")
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0]
      if (!file.type.startsWith("image/")) {
        setError("Please upload a valid image file (JPEG, PNG).")
        return
      }
      if (file.size > 5 * 1024 * 1024) {
        setError("Image is too large. Maximum size is 5MB.")
        return
      }
      setSelectedFile(file)
      setPreviewUrl(URL.createObjectURL(file))
      setResult(null)
      setTreatmentInfo(null)
      setError("")
    }
  }

  const handleScan = async () => {
    if (!selectedFile) return
    setIsScanning(true)
    setError("")
    
    try {
      const formData = new FormData()
      formData.append("crop_type", cropType)
      formData.append("file", selectedFile)

      const res = await fetch(`${API_URL}/api/detection/scan`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`
        },
        body: formData,
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.detail || "Scanning failed")
      }
      
      setResult(data)
      
      try {
        const trRes = await fetch(`${API_URL}/api/detection/treatment?crop=${encodeURIComponent(cropType)}&disease=${encodeURIComponent(data.disease || data.prediction)}`, {
          headers: { "Authorization": `Bearer ${token}` }
        })
        if (trRes.ok) {
          const trData = await trRes.json()
          setTreatmentInfo(trData)
        }
      } catch (e) {
        console.error("Failed to fetch treatment info", e)
      }

    } catch (err: any) {
      setError(err.message || "An error occurred during scanning.")
    } finally {
      setIsScanning(false)
    }
  }

  const parseDiseaseInfo = (explanation: string, lang: "en" | "kn") => {
    if (!explanation) {
      return { isHealthy: false, message: "", about: "Detailed information is currently unavailable for this detection.", remedies: [], treatment: "Specific pesticide guidance is not available for this detection. Please consult the local agriculture officer before chemical application." };
    }
    
    if (explanation.includes("healthy") || explanation.includes("ಆರೋಗ್ಯಕರವಾಗಿ")) {
      return { isHealthy: true, message: explanation, about: "", remedies: [], treatment: "" }
    }

    if (lang === "en") {
      const aboutMatch = explanation.match(/What it is:\s*([\s\S]*?)(?=\n\nSymptoms:|$)/);
      const symptomsMatch = explanation.match(/Symptoms:\s*([\s\S]*?)(?=\n\nPrevention \/ Management:|$)/);
      const preventionMatch = explanation.match(/Prevention \/ Management:\s*([\s\S]*?)$/);

      let about = "";
      if (aboutMatch) about += aboutMatch[1].trim() + "\n\n";
      if (symptomsMatch) about += "**Symptoms:**\n" + symptomsMatch[1].trim();

      let remedies: string[] = [];
      let treatment = "";

      if (preventionMatch) {
        const prevText = preventionMatch[1];
        const sentences = prevText.split('.').map(s => s.trim()).filter(Boolean);
        sentences.forEach(s => {
          if (s.toLowerCase().includes("chemical") || s.toLowerCase().includes("bordeaux")) {
            treatment += (treatment ? " " : "") + s + ".";
          } else {
            remedies.push(s + ".");
          }
        });
      }

      if (!about && !symptomsMatch && !preventionMatch) {
        about = explanation;
      }

      if (!treatment) {
        treatment = "Specific pesticide guidance is not available for this detection. Please consult the local agriculture officer before chemical application.";
      }

      return { isHealthy: false, message: "", about: about.trim(), remedies, treatment };
    } else {
      const aboutMatch = explanation.match(/ಇದು ಏನು:\s*([\s\S]*?)(?=\n\nಲಕ್ಷಣಗಳು:|$)/);
      const symptomsMatch = explanation.match(/ಲಕ್ಷಣಗಳು:\s*([\s\S]*?)(?=\n\nನಿರ್ವಹಣೆ:|$)/);
      const preventionMatch = explanation.match(/ನಿರ್ವಹಣೆ:\s*([\s\S]*?)$/);

      let about = "";
      if (aboutMatch) about += aboutMatch[1].trim() + "\n\n";
      if (symptomsMatch) about += "**ಲಕ್ಷಣಗಳು:**\n" + symptomsMatch[1].trim();

      let remedies: string[] = [];
      let treatment = "";

      if (preventionMatch) {
        const prevText = preventionMatch[1];
        const sentences = prevText.split('.').map(s => s.trim()).filter(Boolean);
        sentences.forEach(s => {
          if (s.includes("ರಾಸಾಯನಿಕ") || s.includes("ಬೋರ್ಡೋ")) {
            treatment += (treatment ? " " : "") + s + ".";
          } else {
            remedies.push(s + ".");
          }
        });
      }
      
      if (!about && !symptomsMatch && !preventionMatch) {
        about = explanation;
      }

      if (!treatment) {
        treatment = "ಈ ರೋಗದ ಪತ್ತೆಗಾಗಿ ನಿರ್ದಿಷ್ಟ ಕೀಟನಾಶಕ ಮಾರ್ಗದರ್ಶನ ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ರಾಸಾಯನಿಕ ಬಳಕೆಯ ಮೊದಲು ಸ್ಥಳೀಯ ಕೃಷಿ ಅಧಿಕಾರಿಯನ್ನು ಸಂಪರ್ಕಿಸಿ.";
      }

      return { isHealthy: false, message: "", about: about.trim(), remedies, treatment };
    }
  }

  const knDiseaseNames: Record<string, string> = {
    "Stem Cracking": "ಕಾಂಡ ಬಿರುಕು",
    "Yellow Leaf Disease": "ಹಳದಿ ಎಲೆ ರೋಗ",
    "Stem Bleeding": "ಕಾಂಡದಿಂದ ರಸ ಸೋರುವಿಕೆ",
    "Mahali Koleroga": "ಮಹಳಿ ಕೊಳೆರೋಗ",
    "Bud Borer": "ಮೊಗ್ಗು ಕೊರೆಯುವ ಹುಳು",
    "Tungro": "ತುಂಗ್ರೊ ರೋಗ",
    "Hispa": "ಹಿಸ್ಪಾ",
    "Downy Mildew": "ಡೌನಿ ಮಿಲ್ಡ್ಯೂ",
    "Dead Heart": "ಕಾಂಡ ಕೊರೆಯುವ ಹುಳು ಹಾನಿ (ಡೆಡ್ ಹಾರ್ಟ್)",
    "Brown Spot": "ಕಂದು ಕಲೆ ರೋಗ",
    "Blast": "ಬೆಂಕಿ ರೋಗ",
    "Bacterial Panicle Blight": "ಬ್ಯಾಕ್ಟೀರಿಯಾದ ತೆನೆ ಒಣಗುವಿಕೆ",
    "Bacterial Leaf Streak": "ಬ್ಯಾಕ್ಟೀರಿಯಾದ ಎಲೆ ಗೆರೆ ರೋಗ",
    "Bacterial Leaf Blight": "ಬ್ಯಾಕ್ಟೀರಿಯಾದ ಎಲೆ ಒಣಗುವಿಕೆ",
    "Healthy Arecanut": "ಆರೋಗ್ಯಕರ ಅಡಿಕೆ",
    "Healthy Paddy": "ಆರೋಗ್ಯಕರ ಭತ್ತ"
  };

  const renderResult = () => {
    if (!result) return null;

    const explanationStr = lang === "en" ? result.explanation_en : result.explanation_kn;
    const parsed = parseDiseaseInfo(explanationStr, lang);
    const confidencePercent = (result.confidence * 100).toFixed(1);
    const isLowConfidence = result.confidence < 0.8;
    const rawDiseaseName = result.disease || result.prediction;
    const diseaseName = lang === "kn" ? (knDiseaseNames[rawDiseaseName] || rawDiseaseName) : rawDiseaseName;
    const isUnknown = rawDiseaseName.toLowerCase().includes("unknown") || (!parsed.isHealthy && !parsed.about);

    return (
      <Card className="w-full shadow-sm border-gray-200">
        <CardContent className="p-0">
          <div className="flex flex-col md:flex-row">
            {/* Left side: Uploaded Image */}
            <div className="md:w-1/3 p-6 border-b md:border-b-0 md:border-r border-gray-100 flex flex-col">
              <div className="relative aspect-square w-full rounded-lg overflow-hidden border border-gray-200 bg-gray-50">
                {previewUrl && (
                  <Image 
                    src={previewUrl} 
                    alt="Uploaded crop" 
                    fill 
                    className="object-cover"
                  />
                )}
              </div>
              <div className="mt-4 text-center">
                <Button variant="outline" className="w-full" onClick={() => {
                  setSelectedFile(null)
                  setPreviewUrl(null)
                  setResult(null)
                  setTreatmentInfo(null)
                  stopCamera()
                }}>
                  {lang === "kn" ? "ಚಿತ್ರವನ್ನು ಬದಲಾಯಿಸಿ" : "Change Image"}
                </Button>
              </div>
            </div>

            {/* Right side: Results */}
            <div className="md:w-2/3 p-6 space-y-6">
              
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-gray-100">
                <div>
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-1">{lang === 'kn' ? 'ಪತ್ತೆಯಾದ ರೋಗ' : 'Detected Disease'}</h3>
                  <div className="flex items-center gap-2">
                    {result.is_healthy ? (
                      <CheckCircle className="h-6 w-6 text-[#116B3A]" />
                    ) : isLowConfidence || isUnknown ? (
                      <AlertTriangle className="h-6 w-6 text-amber-500" />
                    ) : (
                      <AlertTriangle className="h-6 w-6 text-red-500" />
                    )}
                    <h2 className="text-2xl font-bold text-gray-900">
                      {isUnknown ? (lang === "kn" ? "ಈ ರೋಗವನ್ನು ಖಚಿತವಾಗಿ ಗುರುತಿಸಲು ಸಾಧ್ಯವಿಲ್ಲ." : "Unable to confidently identify this disease.") : diseaseName}
                    </h2>
                  </div>
                </div>
                
                <div className="text-right">
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-1">{lang === 'kn' ? 'ನಿಖರತೆ (Confidence)' : 'Confidence'}</h3>
                  <div className="text-2xl font-bold text-gray-900">{confidencePercent}%</div>
                </div>
              </div>

              {isUnknown || isLowConfidence ? (
                <div className="bg-amber-50 border border-amber-200 text-amber-800 p-4 rounded-lg flex items-start gap-3">
                  <ShieldAlert className="h-5 w-5 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium">{lang === 'kn' ? 'ಅನಿಶ್ಚಿತ ಫಲಿತಾಂಶ' : 'Uncertain Result'}</p>
                    <p className="text-sm mt-1">
                      {isLowConfidence 
                        ? (lang === 'kn' ? 'ಕಡಿಮೆ ನಿಖರತೆ — ದಯವಿಟ್ಟು ಬೆಳೆಯ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.' : 'Low confidence — please upload a clearer crop image.') 
                        : (lang === 'kn' ? 'ಈ ರೋಗವನ್ನು ಖಚಿತವಾಗಿ ಗುರುತಿಸಲು ಸಾಧ್ಯವಿಲ್ಲ. AI ಮುನ್ಸೂಚನೆಯು ಅನಿಶ್ಚಿತವಾಗಿರಬಹುದು. ದಯವಿಟ್ಟು ಪೀಡಿತ ಬೆಳೆಯ ಸ್ಪಷ್ಟ ಚಿತ್ರವನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.' : 'Unable to confidently identify this disease. AI prediction may be uncertain. Please upload a clear image of the affected crop part.')}
                    </p>
                  </div>
                </div>
              ) : null}

              {!isUnknown && (
                <>
                  {parsed.isHealthy ? (
                    <div className="bg-green-50 border border-green-200 text-green-800 p-4 rounded-lg">
                      <p>{parsed.message}</p>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <div>
                        <h4 className="text-sm font-bold uppercase tracking-wider text-gray-900 mb-2">{lang === 'kn' ? 'ರೋಗದ ಬಗ್ಗೆ' : 'About the Disease'}</h4>
                        <div className="text-sm text-gray-700 whitespace-pre-wrap">
                          {(parsed.about || "").split('**').map((part: string, i: number) => 
                            i % 2 === 1 ? <strong key={i} className="text-gray-900">{part}</strong> : part
                          )}
                        </div>
                      </div>

                      {parsed.remedies && parsed.remedies.length > 0 && (
                        <div>
                          <h4 className="text-sm font-bold uppercase tracking-wider text-gray-900 mb-2">{lang === 'kn' ? 'ತಕ್ಷಣದ ಪರಿಹಾರಗಳು' : 'Immediate Remedies'}</h4>
                          <ul className="space-y-2">
                            {parsed.remedies.map((remedy: string, idx: number) => (
                              <li key={idx} className="flex items-start gap-2 text-sm text-gray-700">
                                <Check className="h-4 w-4 text-[#116B3A] shrink-0 mt-0.5" />
                                <span>{remedy}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {treatmentInfo?.available ? (
                        <div className="space-y-4">
                          <h4 className="text-sm font-bold uppercase tracking-wider text-gray-900 mb-2">{lang === 'kn' ? 'ಶಿಫಾರಸು ಮಾಡಿದ ಚಿಕಿತ್ಸೆ / ಕೀಟನಾಶಕ' : 'RECOMMENDED TREATMENT / PESTICIDE'}</h4>
                          
                          {treatmentInfo.treatments.map((opt: any, idx: number) => (
                            <div key={idx} className="bg-blue-50 border border-blue-100 p-4 rounded-lg">
                              <h5 className="font-semibold text-blue-900 text-lg mb-2">{opt.name}</h5>
                              
                              <div className="space-y-2 mt-3 pt-3 border-t border-blue-200/50">
                                {opt.purpose && (
                                  <div>
                                    <span className="text-xs font-semibold uppercase text-blue-700 block">{lang === 'kn' ? 'ಉದ್ದೇಶ:' : 'Purpose:'}</span>
                                    <span className="text-sm text-blue-900">{typeof opt.purpose === 'object' ? opt.purpose[lang] : opt.purpose}</span>
                                  </div>
                                )}
                                {opt.application && (
                                  <div>
                                    <span className="text-xs font-semibold uppercase text-blue-700 block">{lang === 'kn' ? 'ಅನ್ವಯಿಸುವ ವಿಧಾನ:' : 'Application:'}</span>
                                    <span className="text-sm text-blue-900">{typeof opt.application === 'object' ? opt.application[lang] : opt.application}</span>
                                  </div>
                                )}
                                {opt.soil_drenching && (
                                  <div>
                                    <span className="text-xs font-semibold uppercase text-blue-700 block">{lang === 'kn' ? 'ಮಣ್ಣಿನ ತೋಯಿಸುವಿಕೆ:' : 'Soil Drenching:'}</span>
                                    <span className="text-sm text-blue-900">{typeof opt.soil_drenching === 'object' ? opt.soil_drenching[lang] : opt.soil_drenching}</span>
                                  </div>
                                )}
                                {opt.root_feeding && (
                                  <div>
                                    <span className="text-xs font-semibold uppercase text-blue-700 block">{lang === 'kn' ? 'ಬೇರು ಮೂಲಕ ನೀಡುವುದು:' : 'Root Feeding:'}</span>
                                    <span className="text-sm text-blue-900">{typeof opt.root_feeding === 'object' ? opt.root_feeding[lang] : opt.root_feeding}</span>
                                  </div>
                                )}
                                {opt.concentration && (
                                  <div>
                                    <span className="text-xs font-semibold uppercase text-blue-700 block">{lang === 'kn' ? 'ಸಾಂದ್ರತೆ:' : 'Concentration:'}</span>
                                    <span className="text-sm text-blue-900">{typeof opt.concentration === 'object' ? opt.concentration[lang] : opt.concentration}</span>
                                  </div>
                                )}
                                {opt.preparation && (
                                  <div>
                                    <span className="text-xs font-semibold uppercase text-blue-700 block">{lang === 'kn' ? 'ತಯಾರಿ:' : 'Preparation:'}</span>
                                    <span className="text-sm text-blue-900">{typeof opt.preparation === 'object' ? opt.preparation[lang] : opt.preparation}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}

                          <div className="bg-amber-50 border border-amber-200 p-4 rounded-lg mt-4">
                            <h5 className="text-xs font-bold uppercase text-amber-800 mb-1">{lang === 'kn' ? 'ಪ್ರಮುಖ ಸೂಚನೆ' : 'Important'}</h5>
                            <p className="text-xs text-amber-900">
                              {treatmentInfo.warning ? (typeof treatmentInfo.warning === 'object' ? treatmentInfo.warning[lang] : treatmentInfo.warning) : (lang === 'kn' ? "ಚಿಕಿತ್ಸಾ ಮಾರ್ಗದರ್ಶನವು ಮೂಲ-ಆಧಾರಿತವಾಗಿದೆ ಮತ್ತು ಅನ್ವಯಿಸುವ ಮೊದಲು ಸ್ಥಳೀಯ ಕೃಷಿ ತಜ್ಞರೊಂದಿಗೆ ದೃಢೀಕರಿಸಬೇಕು." : "Treatment guidance is source-based and should be confirmed with a local agriculture expert and current product label/regulatory requirements before application.")}
                            </p>
                          </div>
                          
                          {treatmentInfo.source && (
                            <div className="mt-2 text-xs text-gray-500 text-right font-medium">
                              {lang === 'kn' ? 'ಮೂಲ:' : 'Source:'} {typeof treatmentInfo.source.name === 'object' ? treatmentInfo.source.name[lang] : treatmentInfo.source.name}
                              {treatmentInfo.source.url && (
                                <a href={treatmentInfo.source.url} target="_blank" rel="noreferrer" className="ml-1 text-blue-600 hover:underline">
                                  {lang === 'kn' ? 'ಮೂಲವನ್ನು ವೀಕ್ಷಿಸಿ' : 'View Source'} &rarr;
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div>
                          <h4 className="text-sm font-bold uppercase tracking-wider text-gray-900 mb-2">{lang === 'kn' ? 'ಶಿಫಾರಸು ಮಾಡಿದ ಚಿಕಿತ್ಸೆ / ಕೀಟನಾಶಕ' : 'Recommended Treatment / Pesticide'}</h4>
                          <div className="bg-blue-50 border border-blue-100 p-4 rounded-lg text-sm text-blue-900 flex items-start gap-2">
                            <CheckCircle className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                            <span>{lang === 'kn' ? 'ನಿರ್ದಿಷ್ಟ ಪರಿಶೀಲಿಸಿದ ಚಿಕಿತ್ಸಾ ಮಾರ್ಗದರ್ಶನ ಪ್ರಸ್ತುತ ಲಭ್ಯವಿಲ್ಲ.' : 'Specific verified treatment guidance is currently unavailable.'}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">Crop Disease Detection</h1>
            <p className="text-gray-500 mt-1">Upload or capture a photo of your crop leaf or plant to detect disease using AI.</p>
          </div>
          
          <div className="flex bg-gray-100 p-1 rounded-lg border border-gray-200 w-fit">
            <button 
              onClick={() => setLang("en")}
              className={`px-4 py-1.5 text-sm rounded-md transition-colors ${lang === 'en' ? 'bg-white shadow-sm font-medium text-gray-900' : 'text-gray-500'}`}
            >
              English
            </button>
            <button 
              onClick={() => setLang("kn")}
              className={`px-4 py-1.5 text-sm rounded-md transition-colors ${lang === 'kn' ? 'bg-white shadow-sm font-medium text-gray-900' : 'text-gray-500'}`}
            >
              ಕನ್ನಡ
            </button>
          </div>
        </div>

        {!result ? (
          <Card className="shadow-sm border-gray-200 max-w-xl mx-auto mt-8">
            <CardContent className="p-6 space-y-6">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Supported Crops</label>
                <div className="flex gap-2">
                  {["Arecanut", "Paddy"].map(c => (
                    <Button
                      key={c}
                      type="button"
                      variant={cropType === c ? "default" : "outline"}
                      className={`flex-1 ${cropType === c ? 'bg-[#116B3A] hover:bg-[#0e5c31] text-white' : ''}`}
                      onClick={() => setCropType(c)}
                    >
                      {c}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Action Buttons: Upload & Camera side by side */}
              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1 gap-2 border-dashed border-gray-300 hover:border-[#116B3A] hover:bg-green-50/50"
                  onClick={() => {
                    stopCamera()
                    fileInputRef.current?.click()
                  }}
                >
                  <UploadCloud className="h-4 w-4 text-[#116B3A]" />
                  <span>Choose Image</span>
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  className={`flex-1 gap-2 transition-colors ${isCameraActive ? 'border-red-400 bg-red-50 text-red-600' : 'border-dashed border-gray-300 hover:border-[#116B3A] hover:bg-green-50/50'}`}
                  onClick={() => {
                    if (isCameraActive) {
                      stopCamera()
                    } else {
                      startCamera()
                    }
                  }}
                >
                  <Camera className="h-4 w-4 text-[#116B3A]" />
                  <span>{isCameraActive ? "Close Camera" : "Open Camera"}</span>
                </Button>
              </div>

              {/* Live Camera View */}
              {isCameraActive && (
                <div className="relative rounded-xl overflow-hidden bg-black border border-gray-200 shadow-inner">
                  <video 
                    ref={videoRef}
                    autoPlay 
                    playsInline 
                    muted 
                    className="w-full h-64 object-cover"
                  />
                  <div className="p-3 bg-black/80 flex items-center justify-between gap-3">
                    <Button 
                      type="button" 
                      variant="ghost" 
                      size="sm" 
                      className="text-white hover:bg-white/20"
                      onClick={stopCamera}
                    >
                      <X className="h-4 w-4 mr-1" /> Cancel
                    </Button>
                    <Button 
                      type="button" 
                      size="sm" 
                      className="bg-[#116B3A] hover:bg-[#0e5c31] text-white gap-2 font-medium"
                      onClick={captureCameraPhoto}
                    >
                      <Camera className="h-4 w-4" /> Capture Photo
                    </Button>
                  </div>
                </div>
              )}

              {/* Camera Error Message */}
              {cameraError && (
                <div className="p-3 bg-amber-50 text-amber-800 rounded-md text-sm border border-amber-200 flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{cameraError}</span>
                </div>
              )}

              {/* Drop Area & Preview */}
              <div 
                className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors cursor-pointer ${previewUrl ? 'border-[#116B3A] bg-green-50' : 'border-gray-200 hover:border-[#116B3A]'}`}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onClick={() => !previewUrl && !isCameraActive && fileInputRef.current?.click()}
              >
                <input 
                  type="file" 
                  ref={fileInputRef}
                  className="hidden" 
                  accept="image/jpeg, image/png, image/webp"
                  onChange={handleFileChange}
                />
                
                {previewUrl ? (
                  <div className="space-y-4">
                    <div className="relative h-48 w-full rounded-lg overflow-hidden border border-gray-200 shadow-sm bg-white">
                      <Image 
                        src={previewUrl} 
                        alt="Crop preview" 
                        fill 
                        className="object-contain"
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" className="flex-1" onClick={(e) => {
                        e.stopPropagation()
                        setSelectedFile(null)
                        setPreviewUrl(null)
                        setResult(null)
                        setTreatmentInfo(null)
                        stopCamera()
                      }}>
                        Change Image
                      </Button>
                      <Button className="flex-1 bg-[#116B3A] hover:bg-[#0e5c31]" onClick={(e) => {
                        e.stopPropagation()
                        handleScan()
                      }} disabled={isScanning}>
                        {isScanning ? "Analyzing crop image..." : "Detect Disease"}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2 py-3">
                    <UploadCloud className="h-8 w-8 text-gray-400 mx-auto" />
                    <p className="font-medium text-gray-700 text-sm">Drag & drop or select an image to preview</p>
                    <p className="text-xs text-gray-500">Supports JPEG, PNG, WebP up to 5MB</p>
                  </div>
                )}
              </div>
              {error && (
                <div className="p-3 bg-red-50 text-red-600 rounded-md text-sm border border-red-100 flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}
            </CardContent>
          </Card>
        ) : (
          renderResult()
        )}
      </div>
    </DashboardLayout>
  )
}
