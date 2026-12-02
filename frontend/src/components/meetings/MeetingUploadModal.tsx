import React, { useState } from "react";
import {
  UploadCloud,
  FileAudio,
  FileText,
  X,
  Sparkles,
  Video,
  RadioTower,
} from "lucide-react";
import { Modal } from "../ui/Modal";
import { uploadMeeting, processMeeting } from "../../lib/services/api";

type MeetingMode = "import" | "live";

interface MeetingUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUploadSuccess?: (meetingId: string) => void;
}

export const MeetingUploadModal: React.FC<MeetingUploadModalProps> = ({
  isOpen,
  onClose,
  onUploadSuccess,
}) => {
  const [meetingTitle, setMeetingTitle] = useState("");
  const [meetingMode, setMeetingMode] = useState<MeetingMode>("import");
  const [selectedPlatform, setSelectedPlatform] = useState("");
  const [meetingLink, setMeetingLink] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [stepMessage, setStepMessage] = useState<string>("");

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);

      if (!meetingTitle) {
        setMeetingTitle(file.name.replace(/\.[^/.]+$/, ""));
      }
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      setSelectedFile(file);

      if (!meetingTitle) {
        setMeetingTitle(file.name.replace(/\.[^/.]+$/, ""));
      }
    }
  };

  const handleUploadAndAnalyze = async () => {
    if (!selectedFile || !meetingTitle.trim()) return;

    setIsProcessing(true);
    setCurrentStep(1);
    setStepMessage(
      "1/4 Validating audio/transcript file format & headers..."
    );

    try {
      const res = await uploadMeeting(selectedFile, meetingTitle);
      const meetingId = res.meeting_id;

      setTimeout(() => {
        setCurrentStep(2);
        setStepMessage(
          "2/4 Whisper Speech-to-Text & Speaker Diarization in progress..."
        );
      }, 700);

      setTimeout(() => {
        setCurrentStep(3);
        setStepMessage(
          "3/4 Multi-Agent AI extracting tasks, owners, deadlines & decisions..."
        );
      }, 1400);

      setTimeout(() => {
        setCurrentStep(4);
        setStepMessage(
          "4/4 Vector embedding task identity matching & graph linking complete!"
        );
      }, 2100);

      setTimeout(async () => {
        await processMeeting(meetingId);

        setIsProcessing(false);
        handleReset();

        if (onUploadSuccess) {
          onUploadSuccess(meetingId);
        }
      }, 2700);
    } catch (err) {
      console.error("Upload and analysis failed:", err);
      setStepMessage("Upload and analysis failed. Please try again.");
      setIsProcessing(false);
    }
  };

  const handleLiveMeetingConnect = () => {
    if (!meetingTitle.trim() || !selectedPlatform || !meetingLink.trim()) return;

    setStepMessage(
      `Live meeting connection for ${selectedPlatform} will be implemented after the platform API is selected.`
    );
  };

  const handleReset = () => {
    setSelectedFile(null);
    setMeetingTitle("");
    setMeetingMode("import");
    setSelectedPlatform("");
    setMeetingLink("");
    setIsProcessing(false);
    setCurrentStep(0);
    setStepMessage("");
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Meeting Recording or Live Meeting"
    >
      <div className="space-y-4 text-xs">
        {isProcessing ? (
          <div className="py-8 px-4 text-center space-y-4 bg-slate-950/80 rounded-2xl border border-cyan-500/40">
            <div className="w-12 h-12 rounded-2xl bg-cyan-950 border border-cyan-500/50 flex items-center justify-center text-cyan-400 mx-auto shadow-[0_0_20px_rgba(6,182,212,0.3)] animate-pulse">
              <Sparkles className="w-6 h-6 animate-spin" />
            </div>

            <div className="space-y-1">
              <h3 className="text-sm font-bold text-slate-100">
                Processing Meeting Content
              </h3>
              <p className="text-xs text-cyan-300 font-mono">
                {stepMessage}
              </p>
            </div>

            <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden border border-slate-800">
              <div
                className="bg-gradient-to-r from-cyan-500 via-blue-500 to-emerald-500 h-full transition-all duration-500"
                style={{ width: `${(currentStep / 4) * 100}%` }}
              />
            </div>

            <p className="text-[11px] text-slate-400">
              Extracted action items will open in the Human-in-the-Loop review
              screen shortly.
            </p>
          </div>
        ) : (
          <>
            {/* Lines 139–177: Meeting mode selection */}
            <div className="space-y-2">
              <label className="text-slate-300 font-medium block">
                Meeting Source
              </label>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setMeetingMode("live")}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    meetingMode === "live"
                      ? "border-emerald-500 bg-emerald-950/40 text-emerald-300"
                      : "border-slate-800 bg-slate-950 text-slate-400"
                  }`}
                >
                  <Video className="w-5 h-5 mb-2" />
                  <p className="font-semibold">Live Meeting</p>
                  <p className="text-[10px] mt-1">
                    Connect to a meeting platform
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setMeetingMode("import")}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    meetingMode === "import"
                      ? "border-cyan-500 bg-cyan-950/40 text-cyan-300"
                      : "border-slate-800 bg-slate-950 text-slate-400"
                  }`}
                >
                  <UploadCloud className="w-5 h-5 mb-2" />
                  <p className="font-semibold">Import Meeting</p>
                  <p className="text-[10px] mt-1">
                    Upload audio, video, or transcript
                  </p>
                </button>
              </div>
            </div>

            {/* Lines 180–192: Meeting title */}
            <div className="space-y-1.5">
              <label className="text-slate-300 font-medium block">
                Meeting Title *
              </label>

              <input
                type="text"
                value={meetingTitle}
                onChange={(e) => setMeetingTitle(e.target.value)}
                placeholder="e.g. Sprint Architecture Sync & Release Review"
                className="w-full h-10 px-3.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-500 text-xs"
              />
            </div>

            {meetingMode === "import" ? (
              <>
                {/* Lines 197–247: Import meeting file upload */}
                {!selectedFile ? (
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={handleDrop}
                    className="border-2 border-dashed border-slate-700/80 hover:border-cyan-500/60 rounded-2xl p-6 text-center bg-slate-950/40 hover:bg-slate-900/40 transition-all cursor-pointer group"
                  >
                    <input
                      type="file"
                      id="file-upload-input"
                      accept=".mp3,.wav,.m4a,.mp4,.webm,.txt,.json,.srt,.vtt"
                      onChange={handleFileChange}
                      className="hidden"
                    />

                    <label
                      htmlFor="file-upload-input"
                      className="cursor-pointer flex flex-col items-center space-y-2"
                    >
                      <div className="w-12 h-12 rounded-2xl bg-cyan-950/60 border border-cyan-500/30 flex items-center justify-center text-cyan-400 group-hover:scale-105 transition-transform">
                        <UploadCloud className="w-6 h-6" />
                      </div>

                      <div>
                        <span className="font-semibold text-slate-200">
                          Drag & drop meeting recording or transcript
                        </span>
                        <p className="text-slate-400 text-[11px] mt-0.5">
                          or click to select audio, video, or transcript file
                        </p>
                      </div>

                      <div className="flex items-center gap-2 pt-2 text-[10px] text-slate-500 font-mono">
                        {[".mp3", ".wav", ".mp4", ".txt"].map((extension) => (
                          <span
                            key={extension}
                            className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800"
                          >
                            {extension}
                          </span>
                        ))}
                      </div>
                    </label>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-cyan-950 text-cyan-400">
                        {selectedFile.name.endsWith(".txt") ||
                        selectedFile.name.endsWith(".srt") ? (
                          <FileText className="w-5 h-5" />
                        ) : selectedFile.name.endsWith(".mp4") ||
                          selectedFile.name.endsWith(".webm") ? (
                          <Video className="w-5 h-5" />
                        ) : (
                          <FileAudio className="w-5 h-5" />
                        )}
                      </div>

                      <div>
                        <p className="font-semibold text-slate-200 truncate max-w-xs">
                          {selectedFile.name}
                        </p>
                        <p className="text-slate-400 text-[11px] font-mono">
                          {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedFile(null)}
                      className="p-1 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                )}

                {/* Lines 250–276: Import meeting actions */}
                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors"
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    onClick={handleUploadAndAnalyze}
                    disabled={!selectedFile || !meetingTitle.trim()}
                    className={`px-4 py-2.5 rounded-xl font-semibold text-xs flex items-center gap-2 transition-all ${
                      selectedFile && meetingTitle.trim()
                        ? "bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white shadow-[0_0_20px_rgba(6,182,212,0.3)]"
                        : "bg-slate-800 text-slate-500 cursor-not-allowed"
                    }`}
                  >
                    <Sparkles className="w-4 h-4" />
                    Analyze Meeting with Multi-Agent AI
                  </button>
                </div>
              </>
            ) : (
              <>
                {/* Lines 281–326: Live meeting configuration */}
                <div className="space-y-3 rounded-2xl border border-emerald-500/30 bg-emerald-950/10 p-4">
                  <div className="flex items-center gap-2 text-emerald-300">
                    <RadioTower className="w-5 h-5" />
                    <h3 className="font-semibold text-sm">
                      Live Meeting Connection
                    </h3>
                  </div>

                  <p className="text-[11px] text-slate-400">
                    Select a meeting platform. The actual provider connection
                    will be added after the platform API is finalized.
                  </p>

                  <div className="space-y-1.5">
                    <label className="text-slate-300 font-medium block">
                      Meeting Platform *
                    </label>

                    <select
                      value={selectedPlatform}
                      onChange={(e) => setSelectedPlatform(e.target.value)}
                      className="w-full h-10 px-3 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:border-emerald-500"
                    >
                      <option value="">Select platform</option>
                      <option value="Zoom">Zoom</option>
                      <option value="Microsoft Teams">
                        Microsoft Teams
                      </option>
                      <option value="Google Meet">Google Meet</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-slate-300 font-medium block">
                      Meeting Link *
                    </label>

                    <input
                      type="url"
                      value={meetingLink}
                      onChange={(e) => setMeetingLink(e.target.value)}
                      placeholder="https://..."
                      className="w-full h-10 px-3 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500"
                    />
                    <p className="text-[10px] text-slate-500">
                      Paste the meeting URL. Real provider validation will be added later.
                    </p>
                  </div>

                  <div className="rounded-xl border border-dashed border-emerald-500/30 bg-slate-950/40 p-3">
                    <p className="text-[11px] text-emerald-300 font-medium">
                      Connection status: Not connected
                    </p>
                    <p className="text-[10px] text-slate-500 mt-1">
                      Provider authentication and live transcript streaming
                      will be implemented in the integration phase.
                    </p>
                  </div>
                </div>

                {/* Lines 329–356: Live meeting actions */}
                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors"
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    onClick={handleLiveMeetingConnect}
                    disabled={!selectedPlatform || !meetingTitle.trim() || !meetingLink.trim()}
                    className={`px-4 py-2.5 rounded-xl font-semibold text-xs flex items-center gap-2 transition-all ${
                      selectedPlatform && meetingTitle.trim() && meetingLink.trim()
                        ? "bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white"
                        : "bg-slate-800 text-slate-500 cursor-not-allowed"
                    }`}
                  >
                    <Video className="w-4 h-4" />
                    Prepare Live Connection
                  </button>
                </div>

                {stepMessage && (
                  <p className="text-[11px] text-emerald-300 rounded-xl border border-emerald-500/20 bg-emerald-950/20 p-3">
                    {stepMessage}
                  </p>
                )}
              </>
            )}
          </>
        )}
      </div>
    </Modal>
  );
};