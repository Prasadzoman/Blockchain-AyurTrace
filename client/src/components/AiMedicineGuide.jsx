import { useState, useEffect } from "react";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

const AiMedicineGuide = ({ batchId, chainInfo }) => {
  const [guide, setGuide] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("overview");

  // Ask AI state
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [chatHistory, setChatHistory] = useState([]);
  const [chatError, setChatError] = useState("");

  useEffect(() => {
    if (!batchId) return;

    let isMounted = true;
    const fetchGuide = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await fetch(`${API_BASE}/api/medicine-guide/${batchId}`, {
          method: "GET",
          credentials: "include",
        });
        const data = await res.json();
        if (!isMounted) return;

        if (res.ok && data.guide) {
          setGuide(data.guide);
        } else {
          setError(data.message || "Failed to load AI Medicine Guide.");
        }
      } catch (err) {
        if (!isMounted) return;
        console.error("AI Medicine Guide fetch error:", err);
        setError("Unable to connect to the medical knowledge service. Please try again later.");
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchGuide();

    return () => {
      isMounted = false;
    };
  }, [batchId]);

  const handleAskQuestion = async (customQuestion) => {
    const q = (customQuestion || question).trim();
    if (!q || asking) return;

    setAsking(true);
    setChatError("");

    const newHistory = [...chatHistory, { role: "user", content: q }];
    setChatHistory(newHistory);
    setQuestion("");

    try {
      const res = await fetch(`${API_BASE}/api/medicine-guide/${batchId}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          question: q,
          history: chatHistory.slice(-4),
        }),
      });

      const data = await res.json();
      if (res.ok && data.answer) {
        setChatHistory([
          ...newHistory,
          {
            role: "assistant",
            content: data.answer,
            disclaimer: data.disclaimer,
          },
        ]);
      } else {
        setChatError(data.message || "Could not generate answer. Please try again.");
      }
    } catch (err) {
      console.error("Ask AI error:", err);
      setChatError("Network error while communicating with AI guide. Please try again.");
    } finally {
      setAsking(false);
    }
  };

  const suggestedQuestions = [
    "What is the best time and vehicle to take this?",
    "Can this be taken alongside prescription medicines?",
    "Is this safe during pregnancy or breastfeeding?",
    "What are the active phytochemicals in this formulation?",
  ];

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-lg border border-emerald-100 p-8 my-6">
        <div className="flex flex-col items-center justify-center space-y-4 py-8">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-emerald-500 border-t-transparent"></div>
          <div className="text-center">
            <h4 className="text-lg font-bold text-gray-800">Generating AI Medicine Guide...</h4>
            <p className="text-sm text-gray-500">
              Analyzing verified batch provenance, botanical ingredients, and pharmacopoeia records.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (error && !guide) {
    return (
      <div className="bg-amber-50 rounded-2xl border border-amber-200 p-6 my-6 text-amber-900">
        <div className="flex items-start space-x-3">
          <span className="text-2xl">⚠️</span>
          <div>
            <h4 className="font-semibold text-amber-950">AI Medicine Guide Temporarily Unavailable</h4>
            <p className="text-sm text-amber-800 mt-1">{error}</p>
            <p className="text-xs text-amber-700 mt-2">
              Note: The supply-chain records and QR verification remain fully intact above.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!guide) return null;

  return (
    <div className="bg-white rounded-2xl shadow-xl border border-emerald-200 overflow-hidden my-8">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-emerald-800 via-teal-700 to-green-700 text-white p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center space-x-2 bg-emerald-900/60 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-semibold tracking-wider uppercase text-emerald-200 mb-2 border border-emerald-400/30">
              <span>Verified Botanical Provenance</span>
              <span>•</span>
              <span>Ayurvedic Pharmacopoeia Standard</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              🌿 AI Medicine Guide
            </h2>
            <p className="text-emerald-100 text-sm mt-1 max-w-2xl">
              Educational medical and pharmacological profile for{" "}
              <span className="font-semibold text-white underline decoration-emerald-400">
                {guide.overview?.medicineName || guide.productName}
              </span>
              , grounded in verified batch lab tests and classical Ayurveda scriptures.
            </p>
          </div>
          <div className="bg-white/10 backdrop-blur-md rounded-xl p-3 border border-white/20 text-xs text-right hidden sm:block">
            <p className="text-emerald-200 font-medium">Batch Reference</p>
            <p className="font-mono text-white text-xs truncate max-w-[180px]">{batchId}</p>
            <p className="text-emerald-300 text-[10px] mt-1">{guide.generatedBy || "Grounded Engine"}</p>
          </div>
        </div>
      </div>

      {/* Mandatory Regulatory Medical Disclaimer */}
      <div className="bg-amber-50 border-y border-amber-200 px-6 py-3.5 flex items-start space-x-3 text-amber-900">
        <span className="text-xl leading-tight">⚕️</span>
        <div className="text-xs md:text-sm font-medium leading-relaxed">
          <strong className="font-bold text-amber-950 uppercase tracking-wide mr-1.5">
            Medical Disclaimer:
          </strong>
          {guide.disclaimer ||
            "This information is for educational purposes only and does not replace professional medical advice. Consult a qualified healthcare professional before taking any medicine."}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-gray-50 border-b border-gray-200 px-4 md:px-6 pt-3 flex flex-wrap gap-2 text-sm">
        {[
          { id: "overview", label: "Overview & Uses", icon: "📋" },
          { id: "conditions", label: "Conditions & Evidence", icon: "🔬" },
          { id: "dosage", label: "How & When to Take", icon: "🥄" },
          { id: "safety", label: "Side Effects & Precautions", icon: "🛡️" },
          { id: "storage", label: "Storage & Expiry", icon: "📦" },
          { id: "ask", label: "Ask AI", icon: "💬" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 rounded-t-xl font-medium transition-all flex items-center space-x-2 ${
              activeTab === tab.id
                ? "bg-white text-emerald-800 border-t-2 border-x border-gray-200 font-bold shadow-sm -mb-px"
                : "text-gray-600 hover:text-emerald-700 hover:bg-gray-100"
            }`}
          >
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Main Content Area */}
      <div className="p-6 md:p-8">
        {/* Tab 1: Overview */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-emerald-50/60 rounded-xl p-5 border border-emerald-100">
                <h3 className="text-sm font-bold text-emerald-900 uppercase tracking-wider mb-2 flex items-center space-x-2">
                  <span>🍃</span>
                  <span>Verified Botanical Ingredients</span>
                </h3>
                <ul className="space-y-2 text-sm text-gray-800">
                  {guide.overview?.verifiedIngredients?.map((item, idx) => (
                    <li key={idx} className="flex items-start space-x-2">
                      <span className="text-emerald-600 font-bold">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                {guide.overview?.activeConstituents?.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-emerald-200/60">
                    <h4 className="text-xs font-semibold text-emerald-800 uppercase tracking-wider mb-2">
                      Active Phytochemical Marker Compounds
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {guide.overview.activeConstituents.map((cmp, i) => (
                        <span
                          key={i}
                          className="bg-white text-emerald-800 text-xs px-2.5 py-1 rounded-md border border-emerald-200 font-medium shadow-xs"
                        >
                          {cmp}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-gray-50 rounded-xl p-5 border border-gray-200">
                <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-2 flex items-center space-x-2">
                  <span>📜</span>
                  <span>Formulation Authority & Uses</span>
                </h3>
                <p className="text-sm text-gray-700 leading-relaxed">
                  {guide.overview?.intendedUses}
                </p>
                <div className="mt-4 pt-3 border-t border-gray-200 text-xs text-gray-600">
                  <p>
                    <strong>Classical Source:</strong> {guide.overview?.formulationScripture}
                  </p>
                  <p className="mt-1">
                    <strong>Target Users:</strong> {guide.whoShouldTake?.intendedUsers}
                  </p>
                </div>
              </div>
            </div>

            {/* Quality & Lab Proof Summary */}
            {guide.qualityAndLabProof?.length > 0 && (
              <div className="bg-teal-50/50 rounded-xl p-5 border border-teal-100">
                <h4 className="text-xs font-bold text-teal-900 uppercase tracking-wider mb-3 flex items-center space-x-2">
                  <span>🔬</span>
                  <span>Laboratory Testing & Quality Verification in Batch</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {guide.qualityAndLabProof.map((lp, i) => (
                    <div key={i} className="bg-white p-3 rounded-lg border border-teal-200/70 text-xs">
                      <p className="font-semibold text-gray-900">{lp.test}</p>
                      <p className="text-teal-700 font-medium mt-0.5">Status: {lp.result}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Conditions & Evidence */}
        {activeTab === "conditions" && (
          <div className="space-y-6">
            {/* Scientific vs Traditional Comparison */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Proven / Scientific */}
              <div className="bg-blue-50/70 rounded-xl p-5 border border-blue-200">
                <div className="flex items-center space-x-2 text-blue-900 mb-3">
                  <span className="text-lg">🔬</span>
                  <h3 className="font-bold text-sm uppercase tracking-wider">
                    Scientifically Investigated Indications
                  </h3>
                </div>
                <p className="text-xs text-blue-800 mb-3 italic">
                  Supported by peer-reviewed phytochemical and clinical pharmacological literature:
                </p>
                <ul className="space-y-2.5 text-sm text-gray-800">
                  {guide.diseasesAndConditions?.provenIndications?.map((item, idx) => (
                    <li key={idx} className="flex items-start space-x-2">
                      <span className="text-blue-600 font-bold mt-0.5">✓</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Classical Traditional Uses */}
              <div className="bg-amber-50/70 rounded-xl p-5 border border-amber-200">
                <div className="flex items-center space-x-2 text-amber-900 mb-3">
                  <span className="text-lg">📜</span>
                  <h3 className="font-bold text-sm uppercase tracking-wider">
                    Classical Ayurvedic Indications
                  </h3>
                </div>
                <p className="text-xs text-amber-800 mb-3 italic">
                  Documented in the Ayurvedic Pharmacopoeia of India (API) & classical Samhitas:
                </p>
                <ul className="space-y-2.5 text-sm text-gray-800">
                  {guide.diseasesAndConditions?.traditionalUses?.map((item, idx) => (
                    <li key={idx} className="flex items-start space-x-2">
                      <span className="text-amber-600 font-bold mt-0.5">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Cure Disclaimer Notice */}
            <div className="bg-red-50 rounded-xl p-4 border border-red-200 text-red-900 flex items-start space-x-3 text-xs md:text-sm">
              <span className="text-xl">⚠️</span>
              <p className="leading-relaxed">
                <strong>Important Evidence Boundary: </strong>
                {guide.diseasesAndConditions?.cureDisclaimer ||
                  "No claim of cure is made for chronic or severe diseases. This herbal formulation is intended as supportive lifestyle nourishment and must not replace prescribed medical therapies."}
              </p>
            </div>
          </div>
        )}

        {/* Tab 3: How & When to Take */}
        {activeTab === "dosage" && (
          <div className="space-y-6">
            <div className="bg-emerald-50/50 rounded-xl p-6 border border-emerald-200">
              <h3 className="text-base font-bold text-emerald-950 mb-4 flex items-center space-x-2">
                <span>🥄</span>
                <span>Dosage & Intake Guidelines</span>
              </h3>

              <div className="space-y-4">
                <div className="bg-white p-4 rounded-xl border border-emerald-100 shadow-xs">
                  <h4 className="text-xs font-bold text-emerald-800 uppercase tracking-wider mb-2">
                    Standard Pharmacopoeial Dosage
                  </h4>
                  <ul className="space-y-2 text-sm text-gray-800">
                    {guide.howAndWhenToTake?.dosageInstructions?.map((d, i) => (
                      <li key={i} className="flex items-start space-x-2">
                        <span className="text-emerald-600 font-bold">•</span>
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="bg-white p-4 rounded-xl border border-gray-200">
                    <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-1 flex items-center space-x-1.5">
                      <span>⏰</span>
                      <span>Timing & Vehicle (Anupana)</span>
                    </h4>
                    <p className="text-gray-800 mt-1">{guide.howAndWhenToTake?.timing}</p>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-gray-200">
                    <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-1 flex items-center space-x-1.5">
                      <span>🩺</span>
                      <span>Practitioner Guidance</span>
                    </h4>
                    <p className="text-gray-800 mt-1">
                      {guide.howAndWhenToTake?.administrationGuidance}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Side Effects & Safety */}
        {activeTab === "safety" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Adverse Effects */}
              <div className="bg-amber-50/60 rounded-xl p-5 border border-amber-200">
                <h3 className="text-sm font-bold text-amber-900 uppercase tracking-wider mb-3 flex items-center space-x-2">
                  <span>⚠️</span>
                  <span>Known Adverse Effects & Tolerance</span>
                </h3>
                <ul className="space-y-2 text-sm text-gray-800">
                  {guide.sideEffects?.knownAdverseEffects?.map((effect, idx) => (
                    <li key={idx} className="flex items-start space-x-2">
                      <span className="text-amber-600 font-bold">•</span>
                      <span>{effect}</span>
                    </li>
                  ))}
                </ul>

                {guide.sideEffects?.warningSigns?.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-amber-200 text-xs text-red-700">
                    <strong>Warning signs to discontinue: </strong>
                    {guide.sideEffects.warningSigns.join("; ")}
                  </div>
                )}
              </div>

              {/* Who Should Avoid */}
              <div className="bg-red-50/60 rounded-xl p-5 border border-red-200">
                <h3 className="text-sm font-bold text-red-900 uppercase tracking-wider mb-3 flex items-center space-x-2">
                  <span>⛔</span>
                  <span>Who Should Avoid (Precautions)</span>
                </h3>
                <div className="space-y-2.5 text-xs md:text-sm text-gray-800">
                  {guide.whoShouldAvoid?.pregnancyAndLactation?.length > 0 && (
                    <p>
                      <strong className="text-red-900">Pregnancy & Lactation:</strong>{" "}
                      {guide.whoShouldAvoid.pregnancyAndLactation.join(" ")}
                    </p>
                  )}
                  {guide.whoShouldAvoid?.children?.length > 0 && (
                    <p>
                      <strong className="text-red-900">Children:</strong>{" "}
                      {guide.whoShouldAvoid.children.join(" ")}
                    </p>
                  )}
                  {guide.whoShouldAvoid?.chronicConditions?.length > 0 && (
                    <p>
                      <strong className="text-red-900">Chronic Conditions:</strong>{" "}
                      {guide.whoShouldAvoid.chronicConditions.join(" ")}
                    </p>
                  )}
                  {guide.whoShouldAvoid?.drugInteractions?.length > 0 && (
                    <p>
                      <strong className="text-red-900">Pharmaceutical Interactions:</strong>{" "}
                      {guide.whoShouldAvoid.drugInteractions.join(" ")}
                    </p>
                  )}
                  {guide.whoShouldAvoid?.allergies?.length > 0 && (
                    <p>
                      <strong className="text-red-900">Allergies:</strong>{" "}
                      {guide.whoShouldAvoid.allergies.join(" ")}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 5: Storage & Expiry */}
        {activeTab === "storage" && (
          <div className="space-y-6">
            <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
              <h3 className="text-base font-bold text-gray-900 mb-4 flex items-center space-x-2">
                <span>📦</span>
                <span>Storage, Shelf-Life & Expiry Guidance</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div className="bg-white p-4 rounded-xl border border-gray-200">
                  <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold">
                    Manufacturing Date
                  </p>
                  <p className="text-base font-bold text-gray-800 mt-1">
                    {guide.storageAndExpiry?.manufacturingDate || "Recorded in batch"}
                  </p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-gray-200">
                  <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold">
                    Estimated Shelf Life
                  </p>
                  <p className="text-base font-bold text-emerald-800 mt-1">
                    {guide.storageAndExpiry?.estimatedShelfLife || "24 Months"}
                  </p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-gray-200">
                  <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold">
                    Calculated Guidance Date
                  </p>
                  <p className="text-base font-bold text-gray-800 mt-1">
                    {guide.storageAndExpiry?.calculatedExpiryGuidance || "See container"}
                  </p>
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-gray-200 text-sm space-y-2">
                <p>
                  <strong>Storage Instructions:</strong>{" "}
                  {guide.storageAndExpiry?.storageInstructions}
                </p>
                <p className="text-xs text-gray-500">
                  <em>{guide.storageAndExpiry?.packagingNote}</em>
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 6: Ask AI */}
        {activeTab === "ask" && (
          <div className="space-y-6">
            <div className="bg-gradient-to-br from-emerald-50 via-teal-50 to-white rounded-xl p-6 border border-emerald-200">
              <div className="flex items-center space-x-2 text-emerald-900 mb-2">
                <span className="text-2xl">💬</span>
                <h3 className="text-lg font-bold">Ask AI About This Medicine</h3>
              </div>
              <p className="text-xs md:text-sm text-gray-600 mb-4">
                Ask specific questions about{" "}
                <span className="font-semibold text-emerald-950">
                  {guide.overview?.medicineName || guide.productName}
                </span>
                . Answers are grounded in the verified botanical provenance of this batch and classical
                pharmacopoeia.
              </p>

              {/* Suggested Questions */}
              <div className="mb-4">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                  Suggested Questions:
                </p>
                <div className="flex flex-wrap gap-2">
                  {suggestedQuestions.map((sq, i) => (
                    <button
                      key={i}
                      onClick={() => handleAskQuestion(sq)}
                      disabled={asking}
                      className="text-xs bg-white text-emerald-800 px-3 py-1.5 rounded-lg border border-emerald-300 hover:bg-emerald-50 hover:border-emerald-500 transition-colors text-left"
                    >
                      {sq}
                    </button>
                  ))}
                </div>
              </div>

              {/* Chat Thread */}
              {chatHistory.length > 0 && (
                <div className="space-y-3 mb-4 max-h-96 overflow-y-auto p-3 bg-white/80 rounded-xl border border-emerald-100">
                  {chatHistory.map((msg, idx) => (
                    <div
                      key={idx}
                      className={`p-3.5 rounded-xl text-sm ${
                        msg.role === "user"
                          ? "bg-emerald-700 text-white ml-auto max-w-[85%] rounded-br-xs"
                          : "bg-gray-100 text-gray-800 mr-auto max-w-[95%] rounded-bl-xs border border-gray-200"
                      }`}
                    >
                      <p className="font-semibold text-xs opacity-80 mb-1">
                        {msg.role === "user" ? "You" : "🌿 AI Medicine Guide"}
                      </p>
                      <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                    </div>
                  ))}
                  {asking && (
                    <div className="p-3 bg-gray-100 text-gray-600 rounded-xl text-xs flex items-center space-x-2 animate-pulse">
                      <div className="h-2 w-2 rounded-full bg-emerald-600"></div>
                      <div className="h-2 w-2 rounded-full bg-emerald-600"></div>
                      <div className="h-2 w-2 rounded-full bg-emerald-600"></div>
                      <span>Consulting botanical knowledge base...</span>
                    </div>
                  )}
                </div>
              )}

              {/* Error in chat */}
              {chatError && (
                <div className="p-3 bg-red-50 text-red-700 rounded-lg text-xs mb-3 border border-red-200">
                  {chatError}
                </div>
              )}

              {/* Input Form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAskQuestion();
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Ask a question about this medicine (e.g. food timing, interactions)..."
                  disabled={asking}
                  className="flex-1 px-4 py-3 rounded-xl border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 text-sm bg-white"
                />
                <button
                  type="submit"
                  disabled={asking || !question.trim()}
                  className="px-5 py-3 bg-emerald-700 text-white font-medium rounded-xl hover:bg-emerald-800 disabled:opacity-50 transition-colors text-sm flex items-center space-x-1.5"
                >
                  {asking ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                  ) : (
                    <span>Ask</span>
                  )}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Source References Footer */}
        {guide.sourceReferences?.length > 0 && (
          <div className="mt-8 pt-4 border-t border-gray-200 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
            <div>
              <span className="font-semibold text-gray-700">Authoritative Sources: </span>
              {guide.sourceReferences.join(" • ")}
            </div>
            <div className="text-[11px] text-emerald-800 font-medium">
              AgastyaTrace Botanical Safety Protocol
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AiMedicineGuide;
