import React, { useState, useEffect } from "react";

export default function EditICSModal({ isOpen, onClose, onSuccess, showToast, icsRecord }) {
  const [currentStep, setCurrentStep] = useState(1);
  const [errors, setErrors] = useState({});
  const [uploadedFile, setUploadedFile] = useState(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const [formData, setFormData] = useState({
    propertyName: "", status: "Serviceable",
    quantity: "", unit: "", unitCost: "", descriptions: "",
    inventoryItemNumber: "", estimatedUsefulLife: "",
  });

  // Define available status options based on current status
  const getAvailableStatusOptions = () => {
    // If editing and current status is Unserviceable or Condemned, only show those two
    if (icsRecord?.status === "Unserviceable" || icsRecord?.status === "Condemned") {
      return ["Unserviceable", "Condemned"];
    }
    // Otherwise show normal active statuses
    return ["Serviceable", "For Repair", "Unserviceable"];
  };

  useEffect(() => {
    if (isOpen && icsRecord) {
      setFormData({
        propertyName: String(icsRecord.propertyName || ""),
        status: String(icsRecord.status || "Serviceable"),
        quantity: String(icsRecord.quantity || ""),
        unit: String(icsRecord.unit || ""),
        unitCost: String(icsRecord.unitCost || ""),
        descriptions: String(icsRecord.descriptions || ""),
        inventoryItemNumber: String(icsRecord.inventoryItemNumber || ""),
        estimatedUsefulLife: String(icsRecord.estimatedUsefulLife || ""),
      });
      setErrors({});
      setCurrentStep(1);
      setUploadedFile(null);
      setFilePreviewUrl(null);
    }
  }, [isOpen, icsRecord]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!['image/jpeg','image/png','image/gif','application/pdf'].includes(file.type)) { alert("Images or PDF only"); return; }
    setUploadedFile(file);
    if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl);
    setFilePreviewUrl(URL.createObjectURL(file));
  };

  const handleDragOver = (e) => e.preventDefault();
  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (!file) return;
    if (!['image/jpeg','image/png','image/gif','application/pdf'].includes(file.type)) { alert("Images or PDF only"); return; }
    setUploadedFile(file);
    if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl);
    setFilePreviewUrl(URL.createObjectURL(file));
  };

  const validate = () => {
    const e = {};
    if (!formData.quantity || isNaN(parseInt(formData.quantity)) || parseInt(formData.quantity) <= 0) e.quantity = "Quantity must be a positive number";
    if (!formData.unit.trim()) e.unit = "Unit is required";
    if (!formData.unitCost || isNaN(parseFloat(formData.unitCost)) || parseFloat(formData.unitCost) <= 0) e.unitCost = "Unit Cost must be a positive number";
    if (!formData.descriptions.trim()) e.descriptions = "Description is required";
    if (!formData.inventoryItemNumber.trim()) e.inventoryItemNumber = "Inventory Item Number is required";
    if (!formData.estimatedUsefulLife || isNaN(parseInt(formData.estimatedUsefulLife)) || parseInt(formData.estimatedUsefulLife) <= 0) e.estimatedUsefulLife = "Estimated Useful Life must be a positive number";
    return e;
  };

  const handleNextStep = () => {
    if (currentStep === 1) {
      const newErrors = validate();
      if (Object.keys(newErrors).length > 0) { setErrors(newErrors); return; }
      setCurrentStep(2);
    } else if (currentStep === 2) {
      setCurrentStep(3);
    }
  };

  const handlePreviousStep = () => { if (currentStep > 1) setCurrentStep(currentStep - 1); };

  const handleSubmit = async () => {
    setIsGenerating(true);
    try {
      const form = new FormData();
      form.append('propertyName', formData.propertyName);
      form.append('status', formData.status);
      form.append('quantity', formData.quantity);
      form.append('unit', formData.unit);
      form.append('unitCost', parseFloat(formData.unitCost).toFixed(2));
      form.append('descriptions', formData.descriptions);
      form.append('inventoryItemNumber', formData.inventoryItemNumber);
      form.append('estimatedUsefulLife', formData.estimatedUsefulLife);
      if (uploadedFile) form.append('file', uploadedFile);

      const res = await fetch(`http://localhost:5002/ics/${icsRecord.id}`, {
        method: 'PUT',
        headers: {
          'x-user-id': localStorage.getItem('userID') || '',
          'x-user-role': localStorage.getItem('userRole') || '',
          'x-department-id': localStorage.getItem('departmentID') || '',
        },
        body: form,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      if (showToast) showToast(`"${icsRecord.propertyName}" has been updated`);
      onSuccess();
      handleClose();
    } catch (err) {
      console.error('Edit ICS error:', err);
      alert(err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleClose = () => {
    setCurrentStep(1);
    setErrors({});
    setUploadedFile(null);
    if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl);
    setFilePreviewUrl(null);
    onClose();
  };

  if (!isOpen) return null;

  const ic = (field) => `px-4 py-3 border rounded-lg focus:outline-none focus:border-red focus:ring-2 focus:ring-red focus:ring-opacity-20 ${errors[field] ? "border-red-500" : "border-gray-300"}`;

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex justify-center items-center z-50" onMouseDown={(e) => !isGenerating && e.target === e.currentTarget && handleClose()}>
      <div className="bg-white rounded-lg shadow-2xl max-w-5xl w-11/12 max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>

        {/* Step Indicator */}
        <div className="border-b border-gray-200 flex-shrink-0 rounded-t-lg overflow-hidden">
          <div className="flex items-center justify-between h-16">
            {["ICS Details", "File Upload", "Review"].map((label, i) => (
              <div key={label} className="w-full h-full">
                <p className={`text-sm font-medium h-full flex flex-1 justify-center items-center uppercase tracking-wide ${currentStep === i + 1 ? "text-white bg-mainTertiary" : "bg-main text-white"}`}>
                  {label}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto py-6 px-6">

          {/* Step 1 */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-6">
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-semibold text-gray-900 uppercase tracking-wide">Property Name</label>
                    <input type="text" name="propertyName" value={formData.propertyName} onChange={handleChange} className={ic('propertyName')} placeholder="Enter property name" />
                    {errors.propertyName && <p className="text-red-500 text-xs mt-1">{errors.propertyName}</p>}
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-semibold text-gray-900 uppercase tracking-wide">Status</label>
                    <div className="flex flex-wrap gap-2">
                      {getAvailableStatusOptions().map((s) => (
                        <button key={s} type="button" onClick={() => setFormData(p => ({ ...p, status: s }))}
                          className={`px-3 py-1.5 rounded-full text-xs font-medium uppercase tracking-wide border-2 cursor-pointer transition ${
                            formData.status === s
                              ? s === 'Serviceable' ? 'bg-green text-greenDark border-transparent'
                                : s === 'Unserviceable' ? 'bg-orange text-orangeDark border-transparent'
                                : s === 'For Repair' ? 'bg-yellow text-yellowDark border-transparent'
                                : 'bg-red text-redDark border-transparent'
                              : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                          }`}>
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-semibold text-gray-900 uppercase tracking-wide">Inventory Item Number</label>
                    <input type="text" name="inventoryItemNumber" value={formData.inventoryItemNumber} onChange={handleChange} className={ic('inventoryItemNumber')} placeholder="Enter inventory item number" />
                    {errors.inventoryItemNumber && <p className="text-red-500 text-xs mt-1">{errors.inventoryItemNumber}</p>}
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-semibold text-gray-900 uppercase tracking-wide">Quantity</label>
                    <input type="number" name="quantity" value={formData.quantity} onChange={handleChange} onKeyDown={(e) => ['e', 'E', '+', '-'].includes(e.key) && e.preventDefault()} className={ic('quantity')} placeholder="Enter quantity" min="1" />
                    {errors.quantity && <p className="text-red-500 text-xs mt-1">{errors.quantity}</p>}
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-semibold text-gray-900 uppercase tracking-wide">Unit</label>
                    <input type="text" name="unit" value={formData.unit} onChange={handleChange} className={ic('unit')} placeholder="e.g., piece, set" />
                    {errors.unit && <p className="text-red-500 text-xs mt-1">{errors.unit}</p>}
                  </div>
                </div>
                <div className="space-y-6">
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-semibold text-gray-900 uppercase tracking-wide">Unit Cost (PHP)</label>
                    <input type="number" name="unitCost" value={formData.unitCost} onChange={handleChange} onKeyDown={(e) => ['e', 'E', '+', '-'].includes(e.key) && e.preventDefault()} className={ic('unitCost')} placeholder="Enter unit cost" step="0.01" min="0" />
                    {errors.unitCost && <p className="text-red-500 text-xs mt-1">{errors.unitCost}</p>}
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-semibold text-gray-900 uppercase tracking-wide">Total Cost (PHP)</label>
                    <input type="text" readOnly
                      value={formData.quantity && formData.unitCost ? `PHP ${(parseFloat(formData.unitCost) * parseInt(formData.quantity)).toLocaleString('en-PH', { minimumFractionDigits: 2 })}` : "—"}
                      className="px-4 py-3 border border-gray-200 rounded-lg bg-gray-50 text-gray-700 cursor-not-allowed" />
                    {formData.unitCost && formData.quantity && (
                      (() => {
                        const total = parseFloat(formData.unitCost) * (parseInt(formData.quantity) || 1);
                        const isPAR = total >= 50000;
                        return (
                          <p className={`text-xs mt-1 font-medium ${isPAR ? 'text-red-500' : 'text-green-600'}`}>
                            {isPAR ? 'PAR (≥ ₱50,000)' : 'ICS (< ₱50,000)'}
                            {isPAR && ' — exceeds ICS threshold'}
                          </p>
                        );
                      })()
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-semibold text-gray-900 uppercase tracking-wide">Description</label>
                    <textarea name="descriptions" value={formData.descriptions} onChange={handleChange} rows={4} className={`${ic('descriptions')} resize-none`} placeholder="Enter description" />
                    {errors.descriptions && <p className="text-red-500 text-xs mt-1">{errors.descriptions}</p>}
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-semibold text-gray-900 uppercase tracking-wide">Estimated Useful Life (Years)</label>
                    <input type="number" name="estimatedUsefulLife" value={formData.estimatedUsefulLife} onChange={handleChange} onKeyDown={(e) => ['e', 'E', '+', '-'].includes(e.key) && e.preventDefault()} className={ic('estimatedUsefulLife')} placeholder="Enter years" min="1" />
                    {errors.estimatedUsefulLife && <p className="text-red-500 text-xs mt-1">{errors.estimatedUsefulLife}</p>}
                  </div>
                </div>
              </div>
              <div className="flex justify-between gap-3 pt-4">
                <button type="button" onClick={handleClose} className="px-6 py-3 border-2 border-red bg-white text-red rounded-lg font-semibold uppercase tracking-wide hover:bg-gray-100 cursor-pointer">Cancel</button>
                <button type="button" onClick={handleNextStep} className="px-6 py-3 bg-red text-white rounded-lg font-semibold uppercase tracking-wide hover:bg-redHover cursor-pointer">Next Step</button>
              </div>
            </div>
          )}

          {/* Step 2 */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div className="flex flex-col gap-2">
                <label className="text-sm font-semibold text-gray-900 uppercase tracking-wide">Upload ICS Documentation</label>
                <div onDragOver={handleDragOver} onDrop={handleDrop} className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center hover:border-red hover:bg-gray-50 transition">
                  <input type="file" id="editIcsFile" accept="image/*,.pdf" onChange={handleFileUpload} className="hidden" />
                  <label htmlFor="editIcsFile" className="cursor-pointer flex flex-col items-center gap-4">
                    <svg className="w-16 h-16 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                    <div>
                      <p className="text-lg font-semibold text-gray-700">{uploadedFile ? uploadedFile.name : (icsRecord?.filetype ? icsRecord.filetype.split('/').pop() + " (Current)" : "Click to upload or drag and drop")}</p>
                      <p className="text-sm text-gray-500 mt-1">Images or PDF only — leave empty to keep current file</p>
                    </div>
                  </label>
                </div>
              </div>
              <div className="flex justify-between gap-3 pt-4">
                <button type="button" onClick={handlePreviousStep} className="px-6 py-3 border-2 border-red bg-white text-red rounded-lg font-semibold uppercase tracking-wide hover:bg-gray-100 cursor-pointer">Previous Step</button>
                <button type="button" onClick={handleNextStep} className="px-6 py-3 bg-red text-white rounded-lg font-semibold uppercase tracking-wide hover:bg-redHover cursor-pointer">Next Step</button>
              </div>
            </div>
          )}

          {/* Step 3 */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-semibold text-gray-900 uppercase tracking-wide">Documentation Preview</label>
                  <div className="border-2 border-gray-300 rounded-lg p-4 bg-gray-50 min-h-64 flex items-center justify-center">
                    {uploadedFile && filePreviewUrl && uploadedFile.type.startsWith('image/') ? (
                      <img src={filePreviewUrl} alt="Preview" className="w-full h-64 object-contain rounded" />
                    ) : uploadedFile && filePreviewUrl && uploadedFile.type === 'application/pdf' ? (
                      <iframe title="PDF Preview" src={filePreviewUrl} className="w-full h-96" />
                    ) : icsRecord?.filetype ? (
                      <div className="text-center">
                        <svg className="w-16 h-16 text-blue-500 mx-auto mb-3" fill="currentColor" viewBox="0 0 20 20"><path d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" /></svg>
                        <p className="text-sm text-gray-700">{icsRecord.filetype.split('/').pop()}</p>
                        <p className="text-xs text-gray-400 mt-1">Keeping existing file</p>
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500">No file</p>
                    )}
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-semibold text-gray-900 uppercase tracking-wide">ICS Details</label>
                  <div className="bg-gray-50 rounded-lg p-6 space-y-3 max-h-96 overflow-y-auto">
                    {[
                      { label: "Property Name", value: formData.propertyName },
                      { label: "Status", value: formData.status },
                      { label: "Inventory Item No.", value: formData.inventoryItemNumber },
                      { label: "Quantity", value: formData.quantity },
                      { label: "Unit", value: formData.unit },
                      { label: "Unit Cost", value: formData.unitCost ? `PHP ${parseFloat(formData.unitCost).toLocaleString('en-PH', { minimumFractionDigits: 2 })}` : "" },
                      { label: "Total Cost", value: formData.quantity && formData.unitCost ? `PHP ${(parseFloat(formData.unitCost) * parseInt(formData.quantity)).toLocaleString('en-PH', { minimumFractionDigits: 2 })}` : "" },
                      { label: "Description", value: formData.descriptions },
                      { label: "Est. Useful Life", value: formData.estimatedUsefulLife ? `${formData.estimatedUsefulLife} year(s)` : "" },
                    ].map(({ label, value }) => (
                      <div key={label} className="border-b border-gray-200 pb-2 last:border-b-0">
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-0.5">{label}</p>
                        <p className="text-sm text-gray-900">{value || <span className="text-gray-400 italic">—</span>}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex justify-between gap-3 pt-4">
                <button type="button" onClick={handlePreviousStep} className="px-6 py-3 border-2 border-red bg-white text-red rounded-lg font-semibold uppercase tracking-wide hover:bg-gray-100 cursor-pointer">Previous Step</button>
                <button type="button" onClick={handleSubmit} disabled={isGenerating} className="px-6 py-3 bg-red text-white rounded-lg font-semibold uppercase tracking-wide hover:bg-redHover cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed">
                  {isGenerating ? "Generating..." : "Save Changes"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
