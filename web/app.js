import { validateChatTransfer, makeChatTransfer, MAX_TRANSFER_BYTES } from "./chat-transfer.js";
import { encryptChatTransfer,decryptChatTransfer,isEncryptedTransfer,validPassphrase,MAX_ENCRYPTED_BYTES } from "./chat-transfer-crypto.js";
import { workspacePreferences, workspaceStatus, workspaceView, safeReadPreferences, safeSavePreferences, WORKSPACE_VIEWS } from "./workspace-home.js";
import { buildPhotoRelief, exportBinaryStl, validateClosedMesh } from "./photo-relief.js";
import { parseObjMesh, parseObjScene } from "./obj-mesh.js";
import { parseGlbScene } from "./glb-mesh.js";
import { packMeshTriangles } from "./mesh-viewer.js";
import { deserializeMeshProject, MAX_MESH_PROJECT_BYTES, serializeMeshProject } from "./mesh-project.js";
import { checkBuildVolumeFit, inspectMeshForPrint, placeMeshObjectOnBuildPlate, planBuildVolumeSplit, suggestBuildVolumeOrientations } from "./mesh-print.js";
import { exportThreeMfPackage } from "./mesh-3mf.js";
import { exportStlBundle } from "./mesh-stl-bundle.js";
import { reviewSql } from "./sql-review.js";
import { diagnoseDatabaseError, reviewExecutionPlan } from "./db-diagnostics.js";
import { resolveModelSelection } from "./model-selection.js";
import {
  appendMeshObject, applyMeshBoolean, combineMeshObjects, createMeshObject, createPrimitiveMesh,
  getBoxDimensions, getSphereDimensions, getCylinderDimensions,
  applyMeshObjectAxisPermutation,
  getMeshPlaneBounds,
  setBoxDimensions, setSphereDimensions, setCylinderDimensions,
  applyMeshBrush, createMeshBrushContext, createMeshObjectDragContext, createMeshVertexDragContext, deleteMeshFace, deleteMeshTriangles,
  extrudeMeshTriangles,
  duplicateMeshObject, exportObjMtlPackage, getMeshVertex, getMeshVertexInView,
  moveMeshObjectInView, moveMeshVertexInView, pickMeshObject, pickMeshSurface, pickMeshVertex, projectMeshTriangles, removeMeshObject, setMeshVertex,
  setMeshFaceColors, setMeshObjectColor,
  repairMeshHoles,
  splitMeshObjectIntoEqualParts,
  subdivideMeshObject
} from "./mesh-editor.js";

let meshRenderer;
let meshRenderScheduled = false;
const meshPointers = new Map();
let meshPinchDistance = 0;
const $ = id => document.getElementById(id);
function readPreferredModel() {
  try { return localStorage.getItem("abshdy.preferredModel") || ""; }
  catch { return ""; }
}

const state = {
  lang: "ar", view: "home", mode: "chat", user: null, workspaceOnline: false, workspaceModelCount: 0,
  conversations: [], projects: [], currentProjectId: "all", currentId: null, currentUpdatedAt: null, currentContinuation: null, currentArchivedAt: null, showArchived: false, image: null, imagePreviewUrl: "",
  hardware: null, preferredModel: readPreferredModel(), modelSelectionSource: "recommendation", busy: false, controller: null, syncingConversation: false, retryPending: false, lastRequest: null,
  mesh: {
    rx: -0.25, ry: 0.52, rz: 0.35, dragging: false, vertexDragging: false, vertexDragContext: null,
    vertexEditMode: false, objectMoveMode: false, objectDragging: false, objectDragChanged: false, objectDragContext: null,
    surfaceDragging: false, surfaceSelecting: false, surfaceBrushContext: null, selectedVertexIndex: null,
    surfaceSelection: { objectId: "", triangles: [] },
    brushCursor: null, undoStack: [], redoStack: [], transformEditTracked: false,
    photoPixels: null, photoMesh: null, triposrReady: false, triposrMissing: [], triposrRuntime: null,
    triposrChecking: false, triposrUnavailable: false, generating: false,
    splitOffsetObjectId: "", printSplitPreview: null,
    generatedMesh: null, generatedObjectId: "", generatedObj: "", generatedCompute: "", generatedInferenceDurationMs: null,
    photoUrl: "", photoName: "", photoSourceName: "", objects: [], selectedObjectId: "", editorInitialized: false, photoMode: false
  }
};

const words = {
  ar: {
    transferExport:"نقل مشفر", transferImport:"استيراد محادثة",
    workspaceHome:"الرئيسية", workspaceTitle:"مساحة عملك الذكية", workspaceOpenChat:"فتح المحادثة",
    workspaceEngine:"المحرك المحلي", workspaceSelectedModel:"النموذج المحدد", workspaceProjects:"المشروعات",
    workspaceVisibleChats:"المحادثات في القائمة الحالية", workspaceShortcuts:"الوصول السريع",
    workspaceChatInfo:"محادثة وبرمجة وتحليل صور", workspaceLibraryInfo:"ملفات وقواعد المشروعات",
    workspaceStudioInfo:"إنشاء وتعديل وتصدير المجسمات", workspaceSandboxInfo:"التنفيذ يخضع للموافقة والإعدادات",
    workspaceAdminInfo:"إدارة الجهاز والنماذج والصلاحيات", workspaceAppearance:"تخصيص الرئيسية",
    workspaceCharacter:"الشخصية", workspacePalette:"الألوان", workspaceAnimate:"الحركة",
    workspaceLocalPrefs:"تُحفظ خيارات المظهر فقط في هذا المتصفح. لا اتصال بمساعد خارجي من هذه الصفحة.",
    workspaceLocked:"سجّل الدخول", workspaceThinking:"معالجة طلب محلي", workspaceOffline:"المحرك غير متصل",
    workspaceNoModel:"المحرك متصل؛ لا يوجد نموذج", workspaceReady:"المحرك متصل؛ النموذج متاح",
    cancel: "إيقاف", retry: "إعادة المحاولة",
    stopped: "تم إيقاف الرد. اضغط إعادة المحاولة لإرساله مرة أخرى.",
    projectScope: "المشروع", allProjects: "كل المشاريع", noProject: "بدون مشروع",
    createProject: "مشروع جديد", projectNamePrompt: "اسم المشروع الجديد",
    projectCreated: "تم إنشاء المشروع", library: "المكتبة",
    libraryTitle: "مكتبة الملفات والقواعد", libraryIntro: "اربط الملفات والقواعد بكل المشاريع أو بمشروع محدد.",
    libraryRetentionNote: "صور الشات وOCR و3D مؤقتة ولا تُحفظ تلقائيًا. لحفظ نسخة محلية، ارفعها بنفسك إلى المكتبة؛ حذفها من المكتبة يزيل النسخة المحفوظة من ملفات أبشدي.",
    libraryFiles: "الملفات", scope: "النطاق", globalScope: "عام لكل المشاريع",
    projectScopeOption: "المشروع الحالي", chooseFile: "اختر ملفًا (حتى 8 ميجابايت)",
    uploadFile: "حفظ الملف في المكتبة", rules: "القواعد المحفوظة",
    editRule: "تعديل", deleteRule: "حذف القاعدة", deleteFile: "حذف الملف",
    editRulePrompt: "عدّل نص القاعدة", confirmDeleteRule: "حذف هذه القاعدة؟", confirmDeleteFile: "حذف هذا الملف نهائيًا؟",
    ruleText: "نص القاعدة", saveRule: "حفظ القاعدة", searchLibrary: "ابحث في الملفات والمحادثات",
    searchPhrase: "عبارة البحث", search: "بحث",
    fileSearchNote: "كل الملفات محفوظة للتنزيل؛ البحث التلقائي يفحص النصوص والشفرة فقط في أحدث 40 ملفًا، حتى 64 كيلوبايت من كل ملف.",
    projectLabel: "مشروع", globalLabel: "عام", ruleSaved: "تم حفظ القاعدة.",
    fileSaved: "تم حفظ الملف.", noSearchResults: "لا توجد نتائج مطابقة.",
    newChat: "محادثة جديدة", recent: "المحادثات الأخيرة", archivedChats: "المحادثات المؤرشفة", showArchived: "الأرشيف", showRecent: "المحادثات الأخيرة", archiveChat: "أرشفة المحادثة", restoreChat: "استعادة المحادثة", signOut: "تسجيل الخروج",
    forgotPassword: "نسيت كلمة المرور؟ عندك رمز استعادة", recoveryCode: "رمز الاستعادة", newPassword: "كلمة المرور الجديدة",
    currentPassword: "كلمة المرور الحالية", confirmPassword: "تأكيد كلمة المرور", recoverPassword: "تغيير كلمة المرور بالرمز",
    backToLogin: "العودة للدخول", changePassword: "تغيير كلمة المرور", savePassword: "حفظ كلمة المرور",
    createRecoveryCode: "إنشاء رمز استعادة", recoveryCodePasswordNote: "أكّد كلمة مرورك الحالية لتغيير رمز الاستعادة.",
    continue: "متابعة", close: "إغلاق", copyCode: "نسخ الرمز", copied: "تم نسخ الرمز.",
    recoveryResultTitle: "نتيجة محاولة الاستعادة", recoveryResultDescription: "لو كان اسم الدخول والرمز صحيحين، تم تغيير كلمة المرور. الرمز الظاهر بديل جديد؛ احفظه. لو لم يعمل الدخول، لم تنطبق الاستعادة.",
    ownerRecoveryTitle: "رمز استعادة المالك", ownerRecoveryDescription: "احفظ هذا الرمز في مكان خاص. لن يظهر مرة أخرى.",
    ownerPasswordlessRecoveryDescription: "تم إنشاء حساب المالك مؤقتًا من غير كلمة مرور. احفظ الرمز؛ استخدمه لاحقًا لتعيين كلمة مرور عند الحاجة إلى تسجيل الدخول من جديد.",
    memberRecoveryTitle: "رمز استعادة العضو", memberRecoveryDescription: "انسخ الرمز وسلّمه للعضو عبر وسيلة خاصة. لن يظهر مرة أخرى.",
    personalRecoveryTitle: "رمز الاستعادة الخاص بك", personalRecoveryDescription: "احفظ الرمز الجديد في مكان خاص. الرمز السابق لم يعد صالحًا.",
    passwordRecoveryDescription: "تم تغيير كلمة المرور وتدوير رمز الاستعادة. احفظ الرمز الجديد في مكان خاص.",
    passwordMismatch: "كلمتا المرور الجديدة غير متطابقتين.", passwordChanged: "تم تغيير كلمة المرور. احفظ رمز الاستعادة الجديد.",
    searchChat: "ابحث في المحادثات", renameChat: "إعادة تسمية",
    exportChat: "تصدير المحادثة", deleteChat: "حذف المحادثة",
    contextLimitNotice: "وصل الطلب إلى حد السياق الذي يقبله الموديل. المحادثة الأصلية محفوظة.",
    continueInNewChat: "كمّل في محادثة جديدة", continuedFrom: "متابعة من المحادثة: ",
    continuationDetails: "نُقلت أحدث الرسائل. بعض الرسائل أو أجزاء أقدم قد لا تكون موجودة هنا.",
    continuationMediaOmitted: "مرفقات الصور لا تنتقل؛ افتح المحادثة الأصلية لمراجعتها أو أرفقها من جديد.",
    chat: "الشات", studio: "استوديو 3D", sandbox: "تنفيذ معزول", admin: "الإدارة",
    assistant: "مساعدك المحلي", welcome: "أهلاً، أبدأ من هنا", model: "الموديل المحلي",
    empty: "اكتب سؤالك بالعربي أو بالإنجليزي.", localNote: "يُحفظ سجل المحادثات على هذا الخادم المحلي.",
    modelOnline: "Ollama شغال والموديل جاهز", ollamaOffline: "Ollama غير متصل",
    ollamaNoModels: "Ollama شغال، بس مفيش موديلات متثبتة",
    ollamaOfflineHint: "شغّل Ollama على نفس الجهاز واضغط تحديث. الشات منفصل عن تحويل الصور لـ3D.",
    ollamaNoModelsHint: "للمحادثة المحلية فقط: افتح PowerShell واكتب ollama pull qwen2.5:3b، وبعدها اضغط تحديث. ده منفصل عن تحويل الصور لـ3D.",
    chatNeedsModel: "اختَر موديل محلي مثبت قبل الإرسال. تثبيت موديل الشات منفصل عن TripoSR وتحويل 3D.",
    refreshStatus: "تحديث حالة Ollama",
    placeholder: "اسأل أبشدي…", image: "صورة", imageUploadLimit: "حتى 20 ميجابايت", privacy: "الصورة لا تُحفظ في سجل المحادثة.",
    send: "إرسال", studioTitle: "استوديو المجسمات",
    extractText: "استخراج النص", ocrRunning: "جارٍ استخراج النص…",
    ocrReady: "أُضيف النص المستخرج للمربع لتراجعه قبل الإرسال.", ocrNoText: "لم يظهر نص واضح في الصورة.",
    ocrBatchLabel: "OCR جماعي", ocrBatchLimit: "حتى 10 ملفات أو صفحات PDF · 20 ميجابايت لكل ملف",
    ocrBatchRun: "استخراج مجموعة", ocrBatchProgress: "جارٍ استخراج الملف {current} من {total}…",
    ocrBatchReady: "اتضاف النص المستخرج للمربع؛ راجع الأرقام والجرعات قبل الإرسال.",
    ocrBatchNoText: "ما ظهرش نص واضح في الملفات المختارة.", ocrBatchLimitError: "الحد الأقصى 10 ملفات، وبحد أقصى 10 صور أو صفحات PDF إجمالًا.",
    ocrBatchTypeError: "اختَر صور PNG أو JPEG أو WebP، أو ملف PDF.", ocrBatchSizeError: "كل ملف لازم يكون 20 ميجابايت أو أقل.",
    ocrBatchPartial: "النص طويل؛ اتضاف الجزء الذي يسع مربع الرسالة فقط.",
    imagePreview: "معاينة الصورة المختارة", removeImage: "إزالة الصورة", imageSelected: "تم اختيار الصورة للمعاينة.",
    imageReading: "جارٍ تجهيز الصورة…", imageReadProgress: "تم تجهيز {percent}% من الصورة.",
    imageSending: "جارٍ إرسال الصورة للمعالجة على الجهاز…", imageOcrProgress: "جارٍ استخراج النص من الصورة…", imageProgress: "تقدم معالجة الصورة",
    meshReferenceAlt: "الصورة الأصلية المستخدمة كبداية للمجسم", photoLoading: "جارٍ تجهيز الصورة ومعاينتها…",
    studioIntro: "حوّل صورة إلى شكل مبدئي، ثم عدّل نقاط المجسم نفسه وأضف أجزاء أو احذفها وحرّكها قبل التصدير.",
    dragHint: "اسحب للدوران · الأسهم للتدوير · +/- للتكبير", meshEditDragHint: "اختَر أداة واسحب على سطح المجسم لتعديله", editMesh: "تعديل شكل المجسم",
    previewZoom: "تكبير المعاينة فقط", resetPreviewView: "إعادة ضبط العرض", zoomPreviewHint: "التكبير للعرض فقط ولا يغيّر أبعاد المجسم أو ملف التصدير.",
    showPassword: "إظهار كلمة المرور", hidePassword: "إخفاء كلمة المرور", signInPasswordHint: "اكتب كلمة مرور حسابك.",
    finishMeshEdit: "إنهاء تعديل الشكل", moveObject: "تحديد وتحريك جزء بالسحب", finishMoveObject: "إنهاء تحريك الجزء",
    moveObjectHint: "اضغط على جزء ظاهر واسحبه لتحريكه في مستوى المعاينة. حقول X/Y/Z تتيح ضبط الحركة على كل محور.",
    objectMoved: "تم تحريك الجزء المحدد.", objectSelected: "الجزء المحدد: ", moveObjectError: "تعذر تحريك الجزء:",
    vertexEditHint: "اضغط على نقطة ظاهرة من المجسم واسحبها لتغيير شكله، أو عدّل إحداثيات النقطة المحددة.",
    vertexX: "إحداثي النقطة X", vertexY: "إحداثي النقطة Y", vertexZ: "إحداثي النقطة Z",
    selectVertex: "اضغط على نقطة ظاهرة من المجسم لتحديدها وسحبها.", vertexEditReady: "اسحب النقطة المحددة لتغيير شكل المجسم.",
    vertexEditError: "تعذر تعديل النقطة:", shape: "شكل جديد", addPart: "إضافة جزء", objectList: "الأجزاء في المجسم",
    surfaceTool: "أداة تعديل السطح", vertexTool: "تحريك نقطة", raiseTool: "رفع السطح", lowerTool: "خفض السطح",
    smoothTool: "تنعيم السطح", selectRegionTool: "تحديد مساحة بالسحب", deleteFaceTool: "حذف مثلث من السطح", addMeshDetail: "إضافة تفاصيل للسطح",
    meshDetailHint: "لو الشكل بسيط ومفيهوش نقاط كفاية، زوّد التفاصيل قبل استخدام الفرشاة. اسحب لفوق أو تحت لتغيير السطح.",
    brushSize: "حجم الفرشاة (مم)", brushStrength: "قوة الفرشاة", meshDetailAdded: "اتضافت نقاط للسطح؛ جرّب فرشاة الرفع أو الخفض.",
    surfaceEditReady: "اسحب رأسيًا على السطح لتعديله. التنعيم يقرب النقاط من جيرانها.",
    surfaceEditError: "تعذر تعديل السطح:", faceDeleted: "اتحذف مثلث من السطح وظهرت فتحة؛ افحصه أو أصلحها قبل الطباعة.",
    faceDeleteWarning: "حذف مثلث يفتح ثقبًا في السطح؛ راجع سلامة المجسم قبل الطباعة.",
    selectRegionHint: "اسحب فوق مساحة من السطح لتحديد مثلثاتها، ثم احذفها معًا.",
    clearRegionSelection: "إلغاء التحديد", deleteSurfaceRegion: "حذف المساحة المحددة",
    regionDeleteWarning: "حذف المساحة يترك فتحة؛ لن يتاح تصدير STL حتى يُصلح المجسم.",
    regionSelectionCount: "المثلثات المحددة:", regionDeleted: "اتحذفت المثلثات المحددة وظهرت فتحة. أصلحها قبل الطباعة.",
    surfacePaintColor: "لون السطح", paintSurfaceSelection: "تلوين المساحة المحددة", surfacePainted: "اتلوّن السطح المحدد.",
    useUniformPartColor: "وحّد لون الجزء", uniformPartColorApplied: "اتوحّد لون السطح كله. تقدر تتراجع وترجع الألوان السابقة.",
    extrusionHeight: "ارتفاع الإضافة (مم)", extrudeSurfaceRegion: "بروز المساحة المحددة",
    extrusionHint: "اختَر مساحة من السطح وحدد ارتفاع بروزها للخارج. لو باقي المجسم فيه فتحة، تصدير STL هيفضل مقفول لحد الإصلاح.",
    regionExtruded: "اتضاف بروز من السطح المحدد والمجسم لسه مغلق.",
    regionExtrudedOpen: "اتضاف البروز، لكن المجسم لسه مفتوح؛ أصلح السطح قبل تصدير STL.",
    regionExtrudeError: "ماقدرتش أضيف البروز:",
    brushNeedsDetail: "النقاط قليلة في هذا المكان. اضغط إضافة تفاصيل للسطح ثم جرّب تاني.",
    undoEdit: "تراجع", redoEdit: "إعادة", saveMeshProject: "حفظ مشروع 3D", loadMeshProject: "فتح مشروع 3D",
    projectSaved: "اتحفظ مشروع المجسم على جهازك. ملف المشروع لا يرفع الصور أو الأجزاء لأي خدمة.",
    projectSavedHistoryTrimmed: "اتحفظ المشروع، مع حذف أقدم خطوات تراجع عشان يفضل الملف داخل الحد الآمن للحجم.",
    projectLoaded: "اتفتح المشروع واتاستعادت الأجزاء والخامات وسجل التراجع.",
    projectLoadedHistoryTrimmed: "اتفتح المشروع، لكن سجل التراجع كان متقلّصًا وقت الحفظ.",
    projectLoadConfirm: "فتح المشروع هيستبدل المشهد الحالي بكل أجزائه وسجل التراجع. أكمل؟",
    projectLoadError: "تعذر فتح مشروع 3D:", projectSaveError: "تعذر حفظ مشروع 3D:",
    nothingToUndo: "مفيش تعديل سابق للتراجع عنه.", nothingToRedo: "مفيش تعديل لإعادته.",
    objectName: "اسم الجزء", partColor: "لون الجزء المحدد", colorUpdated: "اتحدّث لون الجزء المحدد.", colorError: "تعذر تغيير لون الجزء:",
    boxDimensions: "أبعاد الصندوق (مم)", boxWidth: "عرض X", boxHeight: "ارتفاع Y", boxDepth: "عمق Z",
    boxResized: "تم تعديل أبعاد الصندوق.", boxDimensionError: "تعذر تعديل أبعاد الصندوق:",
    sphereDimensions: "أقطار الكرة (مم)", sphereDiameterX: "القطر X", sphereDiameterY: "القطر Y", sphereDiameterZ: "القطر Z",
    sphereResized: "تم تعديل أبعاد الكرة.", sphereDimensionError: "تعذر تعديل أبعاد الكرة:",
    cylinderDimensions: "أبعاد الأسطوانة (مم)", cylinderDiameterX: "قطر X", cylinderHeightY: "ارتفاع Y", cylinderDiameterZ: "قطر Z",
    cylinderResized: "تم تعديل أبعاد الأسطوانة.", cylinderDimensionError: "تعذر تعديل أبعاد الأسطوانة:",
    positionX: "موضع X (مم)", positionY: "موضع Y (مم)", positionZ: "موضع Z (مم)",
    rotationX: "دوران X (°)", rotationY: "دوران Y (°)", rotationZ: "دوران Z (°)",
    duplicatePart: "نسخ الجزء", deletePart: "حذف الجزء", importObj: "استيراد OBJ أو GLB",
    splitPrintTitle: "تقسيم المجسم للطباعة", splitPrintHint: "اقسم جزءًا مغلقًا إلى قطعتين أو أكثر على مستوى محلي باتجاه تحدده متجهة X/Y/Z. سطح كل قص بيتقفل وكل قطعة بتتفحص. المقاطع المجوفة والأوجه المقعرة أو غير المستوية غير مدعومة حاليًا.",
    cutAxis: "اتجاه مستوى القص", customDirection: "مخصص", cutNormalX: "متجهة القص X", cutNormalY: "متجهة القص Y", cutNormalZ: "متجهة القص Z", cutPosition: "موضع مستوى القص (مم)", cutGap: "المسافة بين القطعتين (مم)",
    cutRange: "مدى الإسقاط على متجهة القص: {min} إلى {max} مم.", cutNormalInvalid: "خلي كل مركبة بين ‎-1 و1، ومتخليش المركبات كلها صفر.", cutPieceCount: "عدد القطع (2–12)",
    splitPrintable: "تقسيم الجزء لقطع قابلة للطباعة", exportSelectedStl: "تصدير الجزء المحدد STL",
    splitSuccess: "اتقسم الجزء إلى {count} قطع مغلقة. اختَر كل قطعة وصدّرها STL منفصلًا.",
    splitError: "تعذر تقسيم الجزء:", selectedStlNeedsRepair: "الجزء المحدد غير مغلق أو أوجهه غير سليمة؛ لن يُصدّر STL.",
    repairMeshHoles: "إغلاق الفتحات المستوية", repairHolesHint: "الإغلاق التلقائي للفتحات البسيطة المستوية فقط. الفتحات المنحنية تحتاج تعديلًا أو استيرادًا من جديد.",
    repairHolesSuccess: "اتقفلت الفتحات المستوية واتأكد إن المجسم مغلق وجاهز لفحص الطباعة.", repairHolesError: "ماقدرتش أقفل الفتحات:",
    repairHolesNoOpen: "المجسم مغلق بالفعل ومفيهوش فتحات.", repairHolesNonPlanar: "الفتحة منحنية أو غير مستوية؛ الإغلاق التلقائي مش آمن هنا.",
    repairHolesUnsafe: "حدود الفتحة معقدة أو غير سليمة؛ أصلحها يدويًا أو استورد المجسم من جديد.",
    booleanTitle: "دمج وقصّ مجسمات فعلية", booleanHint: "اختَر جزأين مغلقين، على ألا يزيد كل جزء عن ١٠ آلاف مثلث. الدمج يوحّد الشكلين، والطرح يزيل أداة القص من الجزء الأساسي، والتقاطع يحتفظ بالحجم المشترك. النتيجة شبكة جديدة قابلة للتعديل.",
    booleanTarget: "الجزء الأساسي", booleanTool: "الجزء الثاني / أداة القص", booleanOperation: "العملية الهندسية",
    booleanUnion: "دمج الجزأين", booleanSubtract: "طرح أداة القص", booleanIntersect: "الجزء المشترك",
    booleanApply: "تنفيذ العملية", booleanSuccess: "اتنفذت العملية وبقت النتيجة جزءًا قابلًا للتعديل.", booleanError: "تعذر تنفيذ العملية:",
    booleanTriangleLimit: "قلّل تفاصيل كل جزء لأقل من ١٠ آلاف مثلث.", booleanClosedRequired: "لازم الجزآن يكونوا شبكتين مغلقتين وصح قبل العملية.",
    booleanNoOverlap: "مفيش حجم مشترك بين الجزأين عشان التقاطع يطلع نتيجة.", booleanComplex: "العملية أكبر من الحد الآمن؛ قلّل تفاصيل المجسمات أو استخدم أجزاء أبسط.",
    selectedStlReady: "تم تصدير الجزء المحدد STL بوحدة المليمتر.",
    noSelectedPartPrint: "اختَر جزءًا من المجسم عشان تشوف مقاسه وفحصه قبل التصدير.",
    selectedPartPrintValid: "فحص القطعة: {x} × {y} × {z} مم، {triangles} مثلث، وحجم تقريبي {volume} مم³. الشبكة مغلقة وسليمة هندسيًا.",
    selectedPartPrintInvalid: "فحص القطعة: {x} × {y} × {z} مم، {triangles} مثلث. الشبكة مفتوحة أو فيها أوجه غير سليمة؛ تصدير STL متوقف.",
    selectedPartPrintUnavailable: "تعذر فحص الجزء المحدد؛ لن يتاح تصدير STL.",
    selectedPartPrintNote: "فحص الإغلاق لا يضمن نجاح الطباعة؛ راجع اتجاه القطعة والدعامات وإعدادات الطابعة والخامة في برنامج التقطيع.",
    printerFitTitle: "مقاس سرير الطابعة", printerFitHint: "اكتب المقاس المتاح في X/Y/Z بالملليمتر. الفحص يبدأ من اتجاه الجزء الحالي ويقترح تبديلات محاور 90°؛ لا يضمن نجاح الطباعة.",
    printerFitX: "العرض X (مم)", printerFitY: "العمق Y (مم)", printerFitZ: "الارتفاع Z (مم)",
    printerFitEnter: "اكتب أبعاد السرير الثلاثة لبدء فحص المقاس.", printerFitInvalid: "اكتب لكل محور قيمة بين 1 و10000 مم.", printerFitNeedsClosed: "لا يمكن فحص ملاءمة قطعة مفتوحة؛ أصلحها أو أغلقها أولًا.", printerFitNoPart: "اختَر قطعة لفحص مقاسها.",
    printerFitFits: "أبعاد القطعة {x} × {y} × {z} مم وتناسب السرير المدخل في اتجاهها الحالي.",
    printerFitTooLarge: "أبعاد القطعة {x} × {y} × {z} مم؛ السرير المدخل {bx} × {by} × {bz} مم. المحاور الأكبر من السرير: {axes}.",
    printerFitAlternatives: "تدويرات محاور 90° الأخرى التي تدخل: {options}. ترتيب X/Y/Z يوضح المحاور الأصلية التي ستقابلها؛ اختَر اتجاهًا من القائمة وطبّقه هنا أو في برنامج التقطيع.",
    printerFitNoAlternative: "لا يوجد تبديل محاور بزاوية 90° يدخل القطعة. قسّمها أو استخدم سريرًا أكبر؛ الدوران المائل غير محسوب.",
    printerFitApplyLabel: "الاتجاه البديل", printerFitApplyButton: "تطبيق الاتجاه على الجزء", printerFitApplied: "اتطبق الاتجاه المختار على الجزء؛ تقدر تتراجع عنه.", printerFitApplyError: "تعذر تطبيق الاتجاه:",
    printerBedOriginLabel: "أصل سرير الطابعة", printerBedOriginCentered: "المنتصف: مركز القطعة عند X/Y=0", printerBedOriginCorner: "الزاوية: أقل X/Y يبدأ من 0",
    printerFitPlaceButton: "وضع الجزء على السرير", printerFitPlaced: "اتحط الجزء على السرير حسب الأصل المختار؛ تقدر تتراجع.", printerFitAlreadyPlaced: "الجزء موجود بالفعل عند أصل السرير المختار.", printerFitPlaceError: "تعذر وضع الجزء على السرير:", printerFitPlaceHint: "ينقل الجزء المحدد فقط ويضع قاعدته عند Z=0؛ الأجزاء الأخرى تظل في مكانها.",
    printerSplitPreview: "معاينة قص حسب المقاس", printerSplitApply: "تنفيذ القص", printerSplitPlan: "عدد القطع {count}. مواضع القص حسب محور الطابعة (مم): {cuts}.",
    printerFitAlreadyFits: "الجزء مناسب للمقاس المدخل بالفعل.",
    printerSplitApplied: "اتقسم المجسم إلى {count} قطع بتناسب المقاس المدخل. تقدر تتراجع.",
    printerSplitLimit: "خطة القص دي محتاجة أكتر من 12 قطعة. جرّب تدوير المجسم أو قصّه يدويًا أولًا.",
    printerSplitManual: "ما اتعملتش قطع مغلقة بتناسب المقاس بخطة القص دي. جرّب تغيّر الاتجاه أو تقص يدويًا.",
    modelImportHint: "اختَر ملف GLB أو ملف OBJ ومعه MTL لو موجود. ألوان الخامات تظهر في المعاينة؛ صور الخامات المضمّنة تُحفظ لكن لا تُرسم حاليًا.",
    scaleX: "مقياس X", scaleY: "مقياس Y", scaleZ: "مقياس Z", rotation: "دوران المعاينة",
    exportObj: "تصدير الأجزاء OBJ + MTL", objUnitsHint: "تصدير OBJ يحفظ محاور المشهد وأبعاده بالملليمتر.",
    exportThreeMf: "تصدير المشهد 3MF للطباعة", threeMfHint: "يجمع القطع كأجسام منفصلة داخل ملف واحد وبوحدة المليمتر. لازم كل قطعة تكون شبكة مغلقة وسليمة. ألوان السطح قد تحتاج برنامج تقطيع يدعم امتداد ألوان 3MF؛ صور الخامات المضمّنة لا تُصدّر.",
    threeMfReady: "تم تنزيل ملف 3MF بكل القطع المنفصلة. راجع الألوان واتجاه القطع والدعامات وإعدادات الطابعة والخامة في برنامج التقطيع.",
    threeMfError: "تعذر تجهيز ملف 3MF:", threeMfNeedsRepair: "تصدير الطباعة متوقف: لازم كل قطعة تكون مغلقة وسليمة. أصلح الفتحات البسيطة أو عدّل المجسم، ثم أعد المحاولة.",
    exportStlBundle: "تنزيل كل قطع STL داخل ZIP", stlBundleHint: "يحمل كل جزء صالح في ملف STL مستقل داخل ZIP واحد وبوحدة المليمتر. STL لا يحفظ الألوان؛ استخدم 3MF لو برنامج التقطيع يدعم ألوان المواد.",
    stlBundleReady: "تم تنزيل ملف ZIP بكل القطع. كل ملف STL يمثل جزءًا منفصلًا؛ راجع الاتجاه والدعامات والخامة قبل الطباعة.",
    stlBundleError: "تعذر تجهيز ملفات STL:", stlBundleNeedsRepair: "تصدير دفعة STL متوقف: لازم كل قطعة تكون شبكة مغلقة وسليمة. أصلح الجزء أو احذفه ثم أعد المحاولة.",
    objColorHint: "ملف MTL يحفظ لون كل جزء والمساحات الملوّنة. STL لا يحمل اللون، وصور الخامات المضمّنة لا تُصدّر.", objPackageReady: "تم تنزيل ملفي OBJ وMTL. احتفظ بهما في المجلد نفسه لعرض الألوان.", objExportError: "تعذر تجهيز ملفي OBJ وMTL:",
    imageRef: "ارفع صورة", emptyScene: "المشهد فاضي. أضف شكلًا أو استورد ملف OBJ، وبعدها عدّل كل جزء منفصلًا.",
    meshLimit: "رفع الصورة يحاول إنشاء مجسم كامل عبر TripoSR المحلي. نقش 2.5D خيار منفصل لصورة بارزة مسطحة، وليس بديلًا عن إعادة بناء الجسم.",
    checkingTripoSR: "بفحص ملفات TripoSR المحلية…",
    triposrReady: "فحص TripoSR والموديل المحلي نجح. هبدأ إعادة بناء مجسم كامل على جهازك.",
    triposrInferenceDuration: "مدة تشغيل الموديل: {seconds} ثانية.",
    triposrMissing: "إعادة البناء الكامل غير جاهزة. الملفات أو الإعدادات الناقصة: ",
    triposrLowVram: "ذاكرة كارت الشاشة أقل من 6 جيجابايت المرجعية؛ هنجرب إعدادات أقل للذاكرة ثم المعالج، وقد يكون أبطأ.",
    triposrCpuOnly: "كارت CUDA غير متاح؛ هتتم المعالجة على المعالج وقد تستغرق وقتًا أطول.",
    triposrHostVramUnknown: "فحص الجهاز لم يحدد VRAM؛ فحص جاهزية TripoSR المحلي هو اللي هيحدد CUDA، والـCPU fallback ممكن يكون بطيئًا.",
    triposrHostVramLow: "الكارت المرصود عنده {gb} جيجابايت VRAM، أقل من مرجع TripoSR التقريبي 6 جيجابايت. هنجرب أجزاء أصغر ثم CPU؛ النجاح والسرعة مش مضمونين.",
    triposrHostVramReference: "الكارت المرصود عنده {gb} جيجابايت VRAM وبيوصل للمرجع التقريبي 6 جيجابايت؛ الذاكرة المتاحة وإعداد CUDA لسه بيحددوا نجاح التشغيل.",
    triposrHostRamLow: "RAM المتاحة أقل من 8 جيجابايت، وده ممكن يقيّد تشغيل CPU البديل.",
    triposrUnavailable: "تعذر فحص جاهزية TripoSR. تأكد إن خادم أبشدي المحلي شغال ثم أعد الفحص.",
    refreshTripoSR: "إعادة فحص TripoSR", usePhotoRelief: "إنشاء نقش 2.5D اختياري",
    triposrGuideTitle: "تجهيز TripoSR على الكمبيوتر",
    triposrGuide: "ثبّت PyTorch المناسب لكارت الشاشة في بيئة Python المحلية أولًا؛ الإعداد يستخدم Python 3.10 أو 3.11 أو 3.12. سكريبت الإعداد يطلب تأكيدك قبل تنزيل المصدر والأوزان إلى AppData. بناء torchmcubes على ويندوز قد يحتاج Visual Studio Build Tools مع C++ وWindows SDK؛ وCUDA Toolkit 12+ اختيارية لتسريع استخراج السطح، وإلا قد يستخدم الاستخراج المعالج.",
    triposrCpuNote: "لو مافيش PyTorch شغال، الأمر ده بيجهّز نسخة CPU وأداة جاهزة لاستخراج السطح من غير مترجم C++. التحويل على CPU ممكن ياخد وقت أطول.",
    pytorchLink: "اختيار PyTorch المناسب للجهاز",
    reconstruct3d: "إعادة بناء مجسم كامل محليًا", reconstructing3d: "جارٍ إنشاء المجسم محليًا…",
    triposrNote: "يتطلب تثبيت TripoSR وملفاته على هذا الكمبيوتر. الصورة تذهب إلى خادمك المحلي فقط؛ لا يوجد استدلال سحابي.",
    generatedMeshReady: "تم إنشاء شكل TripoSR مبدئي محليًا. يمكنك تعديل نقاط الشكل نفسه وإضافة أجزاء أو حذفها قبل التصدير.",
    generatedMeshNeedsRepair: "اتحوّل لصيغة 3D قابلة للتعديل، لكن المجسم مفتوح ومش جاهز للطباعة. جرّب إغلاق الفتحات المستوية البسيطة أو عدّل الشكل ثم افحصه تاني.",
    generatedMeshError: "تعذر إنشاء المجسم المحلي:", meshRendererUnavailable: "تعذر عرض المجسم المصمت في هذا المتصفح:", cpuProcessing: "المعالجة تمت على المعالج.",
    cpuFallback: "ذاكرة كارت الشاشة لم تكفِ؛ اكتمل على المعالج.", gpuProcessing: "المعالجة تمت على كارت الشاشة.",
    stlMeshNeedsRepair: "المجسم الناتج غير مغلق بالكامل؛ تصدير STL مقفول حتى إصلاحه.",
    photoMeshLabel: "نقش بارز من الصورة", photoWidth: "عرض المجسم (مم)", photoHeight: "ارتفاع المجسم (مم)",
    photoRelief: "ارتفاع التفاصيل (مم)", photoBase: "سمك القاعدة (مم)", photoContrast: "وضوح التفاصيل",
    photoInvert: "عكس الارتفاعات", photoControls: "إعدادات الطباعة", exportStl: "تصدير STL للطباعة",
    clearPhoto: "إخفاء صورة المصدر", vertices: "نقطة", photoReady: "هذه معاينة نقش 2.5D فقط؛ استخدم إعادة البناء المحلي لإنشاء شكل TripoSR.",
    partAdded: "تمت إضافة الجزء.", partDuplicated: "تم نسخ الجزء.", partDeleted: "تم حذف الجزء.", sceneReady: "المشهد قابل للتحرير. اختَر أي جزء وعدّل مكانه وشكله أو أضف واحذف أجزاء.", transformLimit: "الموضع من ‎-1000 إلى 1000 مم، والدوران حتى ‎±3600°، والمقياس أكبر من صفر وحتى 100.",
    modelImported: "تمت إضافة أجزاء النموذج إلى المشهد:", objImportError: "تعذر استيراد النموذج:",
    photoBadType: "اختر صورة JPEG أو PNG أو WebP لا يتجاوز حجمها 20 ميجابايت.",
    photoTooLarge: "دقة الصورة أكبر من الحد الآمن (12 ميجابكسل). اختر نسخة أصغر.",
    photoDecodeError: "تعذر قراءة الصورة. جرّب ملف صورة آخر.",
    stlReady: "تم تصدير ملف STL بوحدة المليمتر؛ افحص المقاس والاتجاه في برنامج التقطيع قبل الطباعة.",
    stlError: "تعذر تجهيز ملف STL صالح.", photoFileLimit: "صورة حتى 20 ميجابايت",
    photoWidthValue: "العرض", photoHeightValue: "الارتفاع", photoReliefValue: "الارتفاع البارز", photoBaseValue: "سمك القاعدة",
    meshStatus: "حالة المجسم",
    sandboxTitle: "تشغيل كود داخل حاوية معزولة",
    sandboxIntro: "التشغيل اختياري ومغلق افتراضيًا؛ يتطلب Docker وصورة تشغيل محمّلة مسبقًا وموافقة المالك.",
    sandboxCodeNote: "كتابة الكود أو توليده في الشات لا تشغله. راجع النص أعلاه؛ زر التشغيل سيطلب تأكيدًا قبل تشغيله مرة واحدة داخل Docker محلي بلا شبكة أو ملفات من جهازك.",
    sandboxConfirm: "هل تريد تشغيل الكود الظاهر أعلاه مرة واحدة داخل حاوية Docker محلية معزولة؟ لن تتصل الحاوية بالإنترنت ولن تُركّب ملفات جهازك.",
    sandboxRunning: "جارٍ تشغيل النسخة التي وافقت عليها داخل Docker المحلي…",
    sandboxResultSource: "المصدر: خرج حاوية Docker المحلية. النتيجة لا تثبت صحة الكود.",
    sandboxExitCode: "رمز الخروج", sandboxStdout: "الخرج", sandboxStderr: "رسائل الخطأ",
    sandboxNoOutput: "لا يوجد خرج.", sandboxTimedOut: "انتهى وقت التنفيذ.",
    sqlReviewTitle: "مراجعة SQL محلية",
    sqlReviewIntro: "لا يوجد اتصال بقاعدة البيانات؛ الأداة تفحص النص فقط وتبني قالب EXPLAIN لاستعلام SELECT واحد ولا تنفذه.",
    sqlQueryLabel: "استعلام SQL", sqlDialectLabel: "محرك قاعدة البيانات", sqlReviewButton: "فحص وبناء قالب EXPLAIN",
    sqlReviewEligible: "يبدو أنه استعلام SELECT واحدًا قابل للمراجعة الثابتة.",
    sqlReviewBlocked: "لم يُنشأ قالب EXPLAIN:", sqlExplainTemplate: "قالب EXPLAIN غير المنفذ",
    sqlReviewWarnings: "تنبيهات", sqlReviewNoConnection: "لم يتم الاتصال بقاعدة بيانات ولم يُنفذ SQL.",
    dbPlanInput: "الصق خطة التنفيذ هنا", dbPlanButton: "شرح خطة التنفيذ", dbPlanTitle: "ملاحظات على الخطة",
    dbErrorInput: "الصق رسالة الخطأ بعد إزالة كلمات المرور والبيانات الحساسة", dbErrorButton: "شرح الخطأ",
    dbErrorTitle: "تصنيف عام للخطأ", dbDiagnosticRejected: "لم تكتمل المراجعة:",
    diagnostic_invalid_dialect: "اختر محرك قاعدة بيانات مدعومًا.", diagnostic_empty_input: "الصق نصًا للمراجعة.", diagnostic_input_too_long: "النص أطول من الحد المسموح.",
    plan_pg_seq_scan: "تظهر مسحة جدول متتابعة. قد تكون مناسبة لجدول صغير أو مرشح واسع؛ راجع حجم الجدول والصفوف بعد التصفية.",
    plan_pg_index_scan: "تظهر قراءة عبر فهرس. راجع شرط الفهرس وعدد الصفوف الفعلية وتكلفة الوصول لبقية الأعمدة.",
    plan_pg_disk_sort: "الفرز استخدم مساحة مؤقتة على القرص؛ افحص حجم البيانات وترتيب الخطة وإعدادات الذاكرة بحذر.",
    plan_actual_metrics: "النص يتضمن قياسات فعلية. قارن الصفوف والزمن والعقد المتكررة مع توقعات الخطة.",
    plan_estimated_metrics: "النص يتضمن تقديرات تكلفة أو صفوف؛ التقديرات تعتمد على الإحصاءات وقد تختلف عن الواقع.",
    plan_mysql_full_scan: "نوع الوصول يشير إلى قراءة كل صفوف الجدول؛ قد يكون ذلك مناسبًا للجدول الصغير، وإلا راجع الفهرس والشرط.",
    plan_mysql_temp_table: "الخطة تشير إلى جدول مؤقت؛ راجع التجميع والفرز وحجم البيانات.",
    plan_mysql_filesort: "الخطة تشير إلى فرز إضافي؛ راجع ترتيب النتائج والفهارس المتاحة.",
    plan_mysql_index: "الخطة تشير إلى استخدام فهرس؛ قارن الصفوف المفحوصة والمطابقة من المخرجات الأصلية.",
    plan_sqlite_scan: "تظهر قراءة متتابعة في SQLite؛ قد تكون مناسبة لجدول صغير، وإلا راجع شرط البحث والفهرس.",
    plan_sqlite_index_search: "تظهر عملية بحث باستخدام فهرس في SQLite؛ تحقق من ترتيب أعمدة الفهرس وشرط البحث.",
    plan_sqlite_temp_btree: "الخطة تستخدم بنية B-tree مؤقتة؛ راجع الفرز أو التجميع وملاءمة الفهارس.",
    plan_unrecognized: "لم يتعرف الفاحص على عقد معروفة في هذا النص؛ اعرض الخطة كاملة وتحقق من إصدار المحرك.",
    plan_offline_caveat: "هذا تفسير تقريبي للنص الملصق فقط، بلا اتصال بالمحرك أو معرفة المخطط والبيانات. لا يشغّل الاستعلام ولا يثبت صحة الخطة.",
    error_unique: "تعارض قيمة مع قيد فريد. افحص الصف الموجود ومفتاح الإدخال قبل إعادة المحاولة.",
    error_foreign_key: "انتهاك علاقة مفتاح خارجي. تحقق من وجود الصف الأب أو من الصفوف التي تشير إليه.",
    error_missing_table: "المحرك لا يجد الجدول أو العلاقة المذكورة. تحقق من اسم المخطط وقاعدة البيانات والتهجئة.",
    error_missing_column: "المحرك لا يجد العمود المذكور. تحقق من المخطط والأسماء المستعارة وإصدار الترحيل.",
    error_syntax: "المحرك أبلغ عن خطأ صياغة. افحص موضع الخطأ والدوال والكلمات الخاصة بإصدار المحرك.",
    error_cancelled: "أُلغيت العملية أو تجاوزت حد الإيقاف. راجع سبب الإلغاء والمهلة قبل إعادة المحاولة.",
    error_deadlock: "حدث تعارض أقفال دائري. افحص ترتيب تحديث الصفوف والمعاملات المتزامنة قبل أي تعديل.",
    error_serialization: "فشل التزامن بسبب تغير بيانات متزامن. راجع مستوى العزل وأعد المحاولة فقط وفق سياسة التطبيق.",
    error_lock_timeout: "انتهت مهلة انتظار القفل. افحص المعاملات الطويلة والأقفال النشطة.",
    error_authentication: "فشل التوثيق أو الصلاحية. تحقق محليًا من الحساب والمنح من دون مشاركة كلمة المرور.",
    error_connection: "تعذر فتح الاتصال أو فقده. افحص الخدمة والعنوان والمنفذ وسجل المحرك محليًا.",
    error_unknown: "لم يطابق النص رمزًا معروفًا. احتفظ برسالة كاملة منقحة وافحص رمز المحرك وإصداره.",
    error_offline_followup: "تصنيف إرشادي من نص الخطأ فقط؛ لم يحدث اتصال ولم تُرسل الرسالة إلى خادم أو نموذج. لا تعرض أسرارًا أو بيانات حقيقية.",
    language: "اللغة", runCode: "تشغيل مرة واحدة في الحاوية", adminTitle: "إعدادات المالك",
    accountsTitle: "حسابات الأعضاء", accountsIntro: "كل عضو له محادثاته ومشاريعه وملفاته الخاصة. حساب العضو لا يرى إعدادات المالك.",
    accountName: "اسم العرض", accountUsername: "اسم الدخول (3–40 حرفًا إنجليزيًا أو أرقامًا)", accountPassword: "كلمة المرور (12 حرفًا على الأقل)",
    databaseProfilesTitle: "ملفات اتصال قواعد البيانات", databaseProfilesNote: "يحفظ التطبيق البيانات محليًا لمضيف loopback فقط؛ استخدم حساب قاعدة بيانات بصلاحية قراءة فقط. لا يوجد اتصال أو تنفيذ استعلام في هذه المرحلة.",
    databaseProfileName: "اسم الملف", databaseEngine: "المحرك", databaseName: "اسم قاعدة البيانات", databasePort: "المنفذ المحلي",
    databaseUsername: "اسم مستخدم القراءة فقط", databasePassword: "كلمة مرور قاعدة البيانات", databaseSaveProfile: "حفظ ملف الاتصال محليًا",
    databaseDelete: "حذف الملف", databaseDeleteConfirm: "حذف ملف اتصال قاعدة البيانات؟", databaseProfilesSaved: "تم حفظ الملف محليًا.",
    databaseRunSectionTitle: "طلبات مراجعة SQL وموافقتها",
    databaseRunSectionNote: "الطلب يحفظ الاستعلام مشفرًا محليًا. الموافقة تسجل موافقتك فقط؛ لا يوجد محرك اتصال أو تنفيذ حاليًا.",
    databaseRunProfile: "ملف قاعدة البيانات", databaseRunChooseProfile: "اختر ملفًا", databaseRunSql: "استعلام SELECT للمراجعة",
    databaseRunRequestReason: "سبب طلب المراجعة", databaseRunSubmit: "إنشاء طلب غير منفذ", databaseRunQueued: "تم حفظ الطلب للمراجعة؛ لم يُنفذ SQL.",
    databaseRunPending: "بانتظار موافقة المالك", databaseRunApprovedNotRun: "تمت الموافقة؛ لم يُنفذ", databaseRunCancelled: "ملغى قبل التنفيذ", databaseRunUnknown: "حالة غير معروفة",
    databaseRunApprove: "موافقة (بدون تنفيذ)", databaseRunCancel: "إلغاء الطلب", databaseRunApproveConfirm: "سأحفظ موافقتي على الطلب الموضح ولن يُنفذ الآن. بصمة الاستعلام: ",
    databaseRunCancelConfirm: "إلغاء الطلب قبل التنفيذ؟", databaseRunApprovalReason: "سبب الموافقة (1 إلى 300 حرف)", databaseRunSqlPreview: "الاستعلام المحفوظ المشفر",
    createMember: "إنشاء حساب عضو", memberCreated: "تم إنشاء حساب العضو.", enableMember: "تفعيل الحساب", disableMember: "إيقاف الحساب",
    ownerRole: "مالك", memberRole: "عضو", activeUser: "نشط", disabledUser: "متوقف",
    adminIntro: "إعدادات المالك؛ الاستدلال الخارجي معطل، والتشغيل المعزول يتطلب موافقة المالك.",
    auditTitle: "سجل تغييرات الإدارة", auditIntro: "يسجل أسماء العمليات ونطاقها فقط، من غير نص القواعد أو محتوى الملفات أو الأسرار. يحتفظ بآخر 1000 حدث.",
    auditRefresh: "تحديث السجل", auditExport: "تنزيل سجل JSON", auditEmpty: "لا توجد تغييرات بعد.",
    auditActor: "بواسطة", auditScope: "النطاق", auditTarget: "العنصر", auditProject: "مشروع",
    auditRule: "قاعدة", auditFile: "ملف", auditMember: "حساب عضو", auditSettings: "الإعدادات",
    auditRuleCreate: "إضافة قاعدة", auditRuleUpdate: "تعديل قاعدة", auditRuleDelete: "حذف قاعدة",
    auditFileUpload: "إضافة ملف للمكتبة", auditFileDelete: "حذف ملف من المكتبة",
    auditDatabaseProfile: "ملف قاعدة بيانات", auditDatabaseProfileCreate: "حفظ ملف قاعدة بيانات", auditDatabaseProfileDelete: "حذف ملف قاعدة بيانات",
    auditDatabaseRun: "طلب SQL", auditDatabaseRunRequest: "طلب موافقة SQL", auditDatabaseRunApprove: "الموافقة على طلب SQL دون تنفيذ", auditDatabaseRunCancel: "إلغاء طلب SQL",
    auditMemberCreate: "إنشاء حساب عضو", auditMemberEnable: "تفعيل حساب عضو", auditMemberDisable: "إيقاف حساب عضو",
    auditRecoveryCode: "تدوير رمز استعادة عضو", auditSettingsUpdate: "تعديل إعدادات المالك",
    auditFieldAppearance: "المظهر", auditFieldPaidServices: "المزود المدفوع", auditFieldSandbox: "التنفيذ المعزول",
    auditUnknown: "تغيير إداري",
    appearance: "واجهة التطبيق", appName: "اسم التطبيق", accent: "لون التمييز",
    save: "حفظ الإعدادات", localOnlyTitle: "المعالجة المحلية فقط",
    localOnlyNote: "المحادثات والصور تذهب إلى Ollama على هذا الجهاز فقط. أبشدي يرفض عناوين النماذج البعيدة ولا يخزن مفاتيح مزود خارجي.",
    disable: "إيقاف", sandboxControl: "منفّذ الكود المعزول",
    approvalSandbox: "اكتب عبارة الموافقة للتفعيل", enableSandbox: "تفعيل Docker sandbox",
    devices: "الأجهزة والمهام",
    devicesLimit: "سجّل جهازًا كعامل Ollama. الاتصالات من خارج هذا الجهاز تتطلب HTTPS.",
    deviceInvite: "إنشاء رمز تسجيل لمرة واحدة", device: "الجهاز", jobPrompt: "المهمة", jobAutoDevice: "اختيار جهاز محلي تلقائيًا", jobAutoAssigned: "اتختار {device} لتشغيل {model}.",
    sendJob: "إرسال مهمة آمنة",
    footer: "نسخة محلية تجريبية · V120 foundation"
  },
  en: {
    transferExport:"Encrypted transfer", transferImport:"Import chat",
    workspaceHome:"Home", workspaceTitle:"Your AI workspace", workspaceOpenChat:"Open chat",
    workspaceEngine:"Local engine", workspaceSelectedModel:"Selected model", workspaceProjects:"Projects",
    workspaceVisibleChats:"Conversations in current list", workspaceShortcuts:"Quick access",
    workspaceChatInfo:"Chat, coding and image analysis", workspaceLibraryInfo:"Project files and rules",
    workspaceStudioInfo:"Create, edit and export 3D models", workspaceSandboxInfo:"Execution depends on approval and settings",
    workspaceAdminInfo:"Devices, models and permissions", workspaceAppearance:"Customize Home",
    workspaceCharacter:"Character", workspacePalette:"Palette", workspaceAnimate:"Motion",
    workspaceLocalPrefs:"Only appearance preferences are stored in this browser. No external assistant is connected here.",
    workspaceLocked:"Sign in", workspaceThinking:"Processing a local request", workspaceOffline:"Engine offline",
    workspaceNoModel:"Engine online; no model", workspaceReady:"Engine online; model available",
    cancel: "Stop", retry: "Retry",
    stopped: "Response stopped. Press Retry to send it again.",
    projectScope: "Project", allProjects: "All projects", noProject: "No project",
    createProject: "New project", projectNamePrompt: "Name the new project",
    projectCreated: "Project created", library: "Library",
    libraryTitle: "Files and rules library", libraryIntro: "Share files and rules globally or keep them in one project.",
    libraryRetentionNote: "Images used in chat, OCR, and 3D are temporary. To keep a local copy, explicitly save it to the library; deleting it there removes Abshdy's stored copy.",
    libraryFiles: "Files", scope: "Scope", globalScope: "All projects",
    projectScopeOption: "Current project", chooseFile: "Choose a file (up to 8 MB)",
    uploadFile: "Save file to library", rules: "Saved rules",
    editRule: "Edit", deleteRule: "Delete rule", deleteFile: "Delete file",
    editRulePrompt: "Edit rule text", confirmDeleteRule: "Delete this rule?", confirmDeleteFile: "Permanently delete this file?",
    ruleText: "Rule text", saveRule: "Save rule", searchLibrary: "Search files and conversations",
    searchPhrase: "Search phrase", search: "Search",
    fileSearchNote: "All files are available to download. Automatic retrieval scans text and source code in the 40 newest files, up to 64 KB per file.",
    projectLabel: "Project", globalLabel: "Global", ruleSaved: "Rule saved.",
    fileSaved: "File saved.", noSearchResults: "No matching results.",
    newChat: "New chat", recent: "Recent conversations", archivedChats: "Archived conversations", showArchived: "Archive", showRecent: "Recent", archiveChat: "Archive chat", restoreChat: "Restore chat", signOut: "Sign out",
    forgotPassword: "Forgot your password? Use a recovery code", recoveryCode: "Recovery code", newPassword: "New password",
    currentPassword: "Current password", confirmPassword: "Confirm password", recoverPassword: "Reset with recovery code",
    backToLogin: "Back to sign in", changePassword: "Change password", savePassword: "Save password",
    createRecoveryCode: "Create recovery code", recoveryCodePasswordNote: "Confirm your current password to rotate the recovery code.",
    continue: "Continue", close: "Close", copyCode: "Copy code", copied: "Code copied.",
    recoveryResultTitle: "Recovery result", recoveryResultDescription: "If the username and code matched, the password changed. Save the displayed replacement code. If sign-in still fails, recovery did not apply.",
    ownerRecoveryTitle: "Owner recovery code", ownerRecoveryDescription: "Save this code somewhere private. It will not be shown again.",
    ownerPasswordlessRecoveryDescription: "The owner account was created temporarily without a password. Save this code; use it later to set a password if you need to sign in again.",
    memberRecoveryTitle: "Member recovery code", memberRecoveryDescription: "Copy the code and give it to the member privately. It will not be shown again.",
    personalRecoveryTitle: "Your recovery code", personalRecoveryDescription: "Save the new code somewhere private. The previous code no longer works.",
    passwordRecoveryDescription: "The password changed and the recovery code rotated. Save the new code somewhere private.",
    passwordMismatch: "The new passwords do not match.", passwordChanged: "Password changed. Save the new recovery code.",
    searchChat: "Search conversations", renameChat: "Rename",
    exportChat: "Export chat", deleteChat: "Delete chat",
    contextLimitNotice: "The model reached its context limit. The original conversation is saved.",
    continueInNewChat: "Continue in a new chat", continuedFrom: "Continued from: ",
    continuationDetails: "Recent messages were transferred. Some older messages or text may be missing.",
    continuationMediaOmitted: "Image attachments are not transferred. Reopen the original chat or attach them again.",
    chat: "Chat", studio: "3D Studio", sandbox: "Sandbox", admin: "Admin",
    assistant: "Your local assistant", welcome: "Welcome, start here", model: "Local model",
    empty: "Ask in Arabic or English.", localNote: "Conversation history is stored on this local server.",
    modelOnline: "Ollama is running with a model", ollamaOffline: "Ollama is not connected",
    ollamaNoModels: "Ollama is running, but no models are installed",
    ollamaOfflineHint: "Start Ollama on this computer and refresh. Chat is separate from image-to-3D.",
    ollamaNoModelsHint: "For local chat only, open PowerShell and run ollama pull qwen2.5:3b, then refresh. This is separate from image-to-3D.",
    chatNeedsModel: "Choose an installed local model before sending. The chat model is separate from TripoSR and 3D reconstruction.",
    refreshStatus: "Refresh Ollama status",
    placeholder: "Ask Abshdy…", image: "Image", imageUploadLimit: "Up to 20 MB", privacy: "Images are not saved in conversation history.",
    send: "Send", studioTitle: "3D Studio",
    extractText: "Extract text", ocrRunning: "Extracting text…",
    ocrReady: "Extracted text was added to the prompt for review.", ocrNoText: "No readable text was found.",
    ocrBatchLabel: "Batch OCR", ocrBatchLimit: "Up to 10 files or PDF pages · 20 MB per file",
    ocrBatchRun: "Extract batch", ocrBatchProgress: "Extracting file {current} of {total}…",
    ocrBatchReady: "Extracted text was added to the prompt; review numbers and doses before sending.",
    ocrBatchNoText: "No readable text was found in the selected files.", ocrBatchLimitError: "Select at most 10 files, with no more than 10 images or PDF pages in total.",
    ocrBatchTypeError: "Choose PNG, JPEG, or WebP images, or a PDF file.", ocrBatchSizeError: "Each file must be 20 MB or smaller.",
    ocrBatchPartial: "The text is long; only the part that fits in the prompt was added.",
    imagePreview: "Preview of selected image", removeImage: "Remove image", imageSelected: "Image selected for preview.",
    imageReading: "Preparing image…", imageReadProgress: "Prepared {percent}% of the image.",
    imageSending: "Sending the image for local processing…", imageOcrProgress: "Extracting text from the image…", imageProgress: "Image processing progress",
    meshReferenceAlt: "Source image used to start the model", photoLoading: "Preparing the image preview…",
    studioIntro: "Create an initial model from a photo, then edit the mesh itself, add or remove parts, and position them before export.",
    dragHint: "Drag to rotate · Arrow keys rotate · +/- zoom", meshEditDragHint: "Choose a tool and drag over the mesh surface", editMesh: "Edit the mesh shape",
    previewZoom: "Preview zoom only", resetPreviewView: "Reset view", zoomPreviewHint: "Preview zoom only; it does not change the model dimensions or exported file.",
    showPassword: "Show password", hidePassword: "Hide password", signInPasswordHint: "Enter your account password.",
    finishMeshEdit: "Finish shape editing", moveObject: "Select and drag a part", finishMoveObject: "Finish part movement",
    moveObjectHint: "Click a visible part and drag it in the view plane. Use the X/Y/Z fields for precise movement on each axis.",
    objectMoved: "Selected part moved.", objectSelected: "Selected part: ", moveObjectError: "Could not move the part:",
    vertexEditHint: "Click a visible point on the mesh and drag it to reshape the model, or edit its coordinates.",
    vertexX: "Point X", vertexY: "Point Y", vertexZ: "Point Z",
    selectVertex: "Click a visible mesh point to select and drag it.", vertexEditReady: "Drag the selected point to reshape the mesh.",
    vertexEditError: "Could not edit the point:", shape: "New shape", addPart: "Add part", objectList: "Objects in model",
    surfaceTool: "Surface edit tool", vertexTool: "Move a point", raiseTool: "Raise surface", lowerTool: "Lower surface",
    smoothTool: "Smooth surface", selectRegionTool: "Select a surface area", deleteFaceTool: "Remove a surface triangle", addMeshDetail: "Add surface detail",
    meshDetailHint: "If the shape is too simple for the brush, add surface detail first. Drag up or down to reshape it.",
    brushSize: "Brush size (mm)", brushStrength: "Brush strength", meshDetailAdded: "Surface points added. Try the raise or lower brush.",
    surfaceEditReady: "Drag vertically on the surface to reshape it. Smooth moves points toward their neighbors.",
    surfaceEditError: "Could not edit the surface:", faceDeleted: "A surface triangle was removed, leaving an opening. Check or repair it before printing.",
    faceDeleteWarning: "Removing a triangle opens the surface. Check the mesh before printing.",
    selectRegionHint: "Drag over a surface area to select its triangles, then delete them together.",
    clearRegionSelection: "Clear selection", deleteSurfaceRegion: "Delete selected area",
    regionDeleteWarning: "Deleting an area leaves an opening. STL export stays disabled until the mesh is repaired.",
    regionSelectionCount: "Selected triangles:", regionDeleted: "Selected triangles were removed and left an opening. Repair the mesh before printing.",
    surfacePaintColor: "Surface color", paintSurfaceSelection: "Color selected area", surfacePainted: "Selected surface area colored.",
    useUniformPartColor: "Apply one color to the part", uniformPartColorApplied: "Applied one color to the whole surface. Undo restores the previous colors.",
    extrusionHeight: "Extrusion height (mm)", extrudeSurfaceRegion: "Raise selected surface area",
    extrusionHint: "Select a surface area and set how far it rises. STL export still checks the entire mesh for open surfaces.",
    regionExtruded: "The selected surface was extruded and the solid remains closed.",
    regionExtrudedOpen: "The protrusion was added, but the mesh is still open. Repair it before exporting STL.",
    regionExtrudeError: "Could not extrude the surface area:",
    brushNeedsDetail: "There are too few points here. Add surface detail and try again.",
    undoEdit: "Undo", redoEdit: "Redo", saveMeshProject: "Save 3D project", loadMeshProject: "Open 3D project",
    projectSaved: "The 3D project was saved on this device. Its mesh and images are not uploaded to a service.",
    projectSavedHistoryTrimmed: "The project was saved; older undo steps were removed to keep the file within the safe size limit.",
    projectLoaded: "The project was opened with its parts, materials, and undo history.",
    projectLoadedHistoryTrimmed: "The project was opened, but its undo history had already been shortened when saved.",
    projectLoadConfirm: "Opening this project replaces the current scene and its undo history. Continue?",
    projectLoadError: "Could not open the 3D project:", projectSaveError: "Could not save the 3D project:",
    nothingToUndo: "There is no previous edit to undo.", nothingToRedo: "There is no edit to redo.",
    objectName: "Part name", partColor: "Selected part color", colorUpdated: "Selected part color updated.", colorError: "Could not change the part color:",
    boxDimensions: "Box dimensions (mm)", boxWidth: "Width X", boxHeight: "Height Y", boxDepth: "Depth Z",
    boxResized: "Box dimensions updated.", boxDimensionError: "Could not edit the box dimensions:",
    sphereDimensions: "Sphere diameters (mm)", sphereDiameterX: "Diameter X", sphereDiameterY: "Diameter Y", sphereDiameterZ: "Diameter Z",
    sphereResized: "Sphere dimensions updated.", sphereDimensionError: "Could not edit the sphere dimensions:",
    cylinderDimensions: "Cylinder dimensions (mm)", cylinderDiameterX: "Diameter X", cylinderHeightY: "Height Y", cylinderDiameterZ: "Diameter Z",
    cylinderResized: "Cylinder dimensions updated.", cylinderDimensionError: "Could not edit the cylinder dimensions:",
    positionX: "Position X (mm)", positionY: "Position Y (mm)", positionZ: "Position Z (mm)",
    rotationX: "Rotation X (°)", rotationY: "Rotation Y (°)", rotationZ: "Rotation Z (°)",
    duplicatePart: "Duplicate part", deletePart: "Delete part", importObj: "Import OBJ or GLB",
    splitPrintTitle: "Split the model for printing", splitPrintHint: "Split a closed part into two or more pieces on a local plane whose direction is set by its X/Y/Z normal vector. Each cut is capped and every piece is checked. Hollow cross-sections and concave or non-planar faces are not supported yet.",
    cutAxis: "Cut-plane direction", customDirection: "Custom", cutNormalX: "Cut normal X", cutNormalY: "Cut normal Y", cutNormalZ: "Cut normal Z", cutPosition: "Cut-plane position (mm)", cutGap: "Gap between pieces (mm)",
    cutRange: "Projection range along the cut direction: {min} to {max} mm.", cutNormalInvalid: "Keep every component between -1 and 1, and do not set all of them to zero.", cutPieceCount: "Number of pieces (2–12)",
    splitPrintable: "Split this part into printable pieces", exportSelectedStl: "Export selected part as STL",
    splitSuccess: "The part was split into {count} closed pieces. Select each piece and export its own STL.",
    splitError: "Could not split the part:", selectedStlNeedsRepair: "The selected part is open or has invalid winding; STL was not exported.",
    repairMeshHoles: "Cap flat openings", repairHolesHint: "Automatic capping handles simple planar openings only. Curved openings need reshaping or a fresh import.",
    repairHolesSuccess: "Flat openings were capped and the mesh passed the closed-surface check.", repairHolesError: "Could not cap the openings:",
    repairHolesNoOpen: "The mesh is already closed and has no openings.", repairHolesNonPlanar: "This opening is curved or non-planar; automatic capping would be unsafe.",
    repairHolesUnsafe: "The opening boundary is complex or invalid. Repair it manually or import the model again.",
    booleanTitle: "Combine or cut solid meshes", booleanHint: "Choose two closed parts with at most 10,000 triangles each. Union joins their shapes, subtraction removes the tool from the target, and intersection keeps their shared volume. The result is a new editable mesh.",
    booleanTarget: "Target part", booleanTool: "Second part / cutting tool", booleanOperation: "Solid operation",
    booleanUnion: "Union both parts", booleanSubtract: "Subtract the tool", booleanIntersect: "Keep the intersection",
    booleanApply: "Apply operation", booleanSuccess: "Operation complete. The result is an editable part.", booleanError: "Could not apply the operation:",
    booleanTriangleLimit: "Reduce each part to fewer than 10,000 triangles.", booleanClosedRequired: "Both parts must be valid closed meshes before this operation.",
    booleanNoOverlap: "The parts share no volume, so intersection has no result.", booleanComplex: "The operation exceeded its safe processing limit. Reduce mesh detail or use simpler parts.",
    selectedStlReady: "Selected part exported as an STL in millimeters.",
    noSelectedPartPrint: "Select a model part to see its size and print check before export.",
    selectedPartPrintValid: "Part check: {x} × {y} × {z} mm, {triangles} triangles, about {volume} mm³. The mesh is closed with valid face orientation.",
    selectedPartPrintInvalid: "Part check: {x} × {y} × {z} mm, {triangles} triangles. The mesh is open or has invalid faces; STL export is disabled.",
    selectedPartPrintUnavailable: "Could not inspect the selected part; STL export is disabled.",
    selectedPartPrintNote: "A closed-mesh check does not guarantee a successful print; review part orientation, supports, printer, and material settings in your slicer.",
    printerFitTitle: "Printer bed size", printerFitHint: "Enter the usable X/Y/Z dimensions in millimeters. The check starts from the current orientation and suggests 90° axis permutations; it does not guarantee a successful print.",
    printerFitX: "Width X (mm)", printerFitY: "Depth Y (mm)", printerFitZ: "Height Z (mm)",
    printerFitEnter: "Enter all three bed dimensions to check fit.", printerFitInvalid: "Enter a value from 1 to 10000 mm for each axis.", printerFitNeedsClosed: "An open part cannot pass the fit check; repair or close it first.", printerFitNoPart: "Select a part to check its size.",
    printerFitFits: "The part is {x} × {y} × {z} mm and fits the entered bed in its current orientation.",
    printerFitTooLarge: "The part is {x} × {y} × {z} mm; the entered bed is {bx} × {by} × {bz} mm. Oversized axes: {axes}.",
    printerFitAlternatives: "Other fitting 90° axis permutations: {options}. The X/Y/Z order shows which original axes map to the bed axes; choose one and apply it here or in your slicer.",
    printerFitNoAlternative: "No 90° axis permutation fits. Split the part or use a larger bed; angled rotations are not checked.",
    printerFitApplyLabel: "Alternative orientation", printerFitApplyButton: "Apply orientation to part", printerFitApplied: "Applied the selected orientation to the part. You can undo this edit.", printerFitApplyError: "Could not apply orientation:",
    printerBedOriginLabel: "Printer bed origin", printerBedOriginCentered: "Centered: part center at X/Y=0", printerBedOriginCorner: "Corner: minimum X/Y starts at 0",
    printerFitPlaceButton: "Place part on bed", printerFitPlaced: "Placed the part using the selected bed origin. You can undo this edit.", printerFitAlreadyPlaced: "The part is already at the selected bed origin.", printerFitPlaceError: "Could not place part on bed:", printerFitPlaceHint: "Moves only the selected part and puts its lowest Z at 0; other parts stay where they are.",
    printerSplitPreview: "Preview cuts to fit", printerSplitApply: "Apply cuts", printerSplitPlan: "{count} pieces. Cut positions by printer axis (mm): {cuts}.",
    printerFitAlreadyFits: "The selected part already fits.",
    printerSplitApplied: "Split into {count} pieces that fit the entered dimensions. You can undo the edit.",
    printerSplitLimit: "This plan needs more than 12 pieces. Try rotating the part or cutting it manually first.",
    printerSplitManual: "This plan could not create closed pieces that fit. Try a different orientation or cut manually.",
    modelImportHint: "Choose a GLB, or an OBJ and its MTL file. Material colors show in the preview; embedded texture images are stored but not rendered yet.",
    scaleX: "Scale X", scaleY: "Scale Y", scaleZ: "Scale Z", rotation: "Preview rotation",
    exportObj: "Export parts as OBJ + MTL", objUnitsHint: "OBJ exports use the scene axes and millimeter dimensions.",
    exportThreeMf: "Export scene as printable 3MF", threeMfHint: "Keeps scene parts as separate objects in one file using millimeter units. Every part must be a valid closed mesh. Surface colors may need a slicer that supports the 3MF Materials extension; embedded texture images are not exported.",
    threeMfReady: "Downloaded one 3MF file with the parts kept separate. Review colors, part orientation, supports, printer, and material settings in your slicer.",
    threeMfError: "Could not prepare the 3MF file:", threeMfNeedsRepair: "Print export stopped: every part must be a valid closed mesh. Repair simple openings or edit the mesh, then try again.",
    exportStlBundle: "Download all STL parts as ZIP", stlBundleHint: "Packages each valid scene part as a separate STL file in millimeters. STL does not preserve colors; use 3MF when your slicer supports material colors.",
    stlBundleReady: "Downloaded a ZIP with every part. Each STL is a separate piece; review orientation, supports, and material before printing.",
    stlBundleError: "Could not prepare the STL files:", stlBundleNeedsRepair: "STL bundle export stopped: every part must be a valid closed mesh. Repair or remove the part, then try again.",
    objColorHint: "The MTL file stores each part's color and painted surface areas. STL does not store color, and embedded texture images are not exported.", objPackageReady: "OBJ and MTL files downloaded. Keep them in the same folder to show the colors.", objExportError: "Could not prepare the OBJ and MTL files:",
    imageRef: "Upload a photo", emptyScene: "The scene is empty. Add a shape or import an OBJ, then edit each part separately.",
    meshLimit: "Uploading a photo tries full local reconstruction with TripoSR. A 2.5D relief is an optional flat-backed photo print, not a replacement for full object reconstruction.",
    checkingTripoSR: "Checking local TripoSR files…",
    triposrReady: "TripoSR, its Python imports, and local model files passed checks. Starting full reconstruction on this computer.",
    triposrInferenceDuration: "Model inference time: {seconds} sec.",
    triposrMissing: "Full reconstruction is not ready. Missing files or settings: ",
    triposrLowVram: "GPU memory is below the upstream 6 GB reference; Abshdy will try smaller chunks, then CPU fallback, which may be slower.",
    triposrCpuOnly: "CUDA is unavailable; reconstruction will run on the CPU and may take longer.",
    triposrHostVramUnknown: "The hardware check could not determine VRAM. Local TripoSR readiness will check CUDA; CPU fallback may be slow.",
    triposrHostVramLow: "The detected GPU has {gb} GB VRAM, below TripoSR's approximate 6 GB reference. Smaller chunks then CPU fallback will be tried; success and speed are not guaranteed.",
    triposrHostVramReference: "The detected GPU has {gb} GB VRAM, meeting TripoSR's approximate 6 GB reference. Free memory and CUDA setup still determine whether inference succeeds.",
    triposrHostRamLow: "Available RAM is below 8 GB, which may constrain CPU fallback.",
    triposrUnavailable: "Could not check TripoSR readiness. Make sure the local Abshdy server is running, then check again.",
    refreshTripoSR: "Recheck TripoSR", usePhotoRelief: "Create optional 2.5D relief",
    triposrGuideTitle: "Set up TripoSR on this computer",
    triposrGuide: "First install a PyTorch build suited to your GPU in the local Python environment; setup uses Python 3.10, 3.11, or 3.12. The script asks before downloading source and weights into AppData. Building torchmcubes on Windows may require Visual Studio Build Tools with C++ and the Windows SDK; CUDA Toolkit 12+ is optional for GPU surface extraction, otherwise extraction may use the CPU.",
    triposrCpuNote: "If PyTorch is unavailable, this command installs the CPU build and a prebuilt surface extractor without a C++ compiler. CPU reconstruction can take longer.",
    pytorchLink: "Choose the right PyTorch build for this device",
    reconstruct3d: "Reconstruct a full 3D object locally", reconstructing3d: "Reconstructing locally…",
    triposrNote: "TripoSR and its model files must be installed on this computer. The image goes only to your local server; inference is not cloud-hosted.",
    generatedMeshReady: "The initial TripoSR model was created locally. Edit mesh points or add and remove parts before export.",
    generatedMeshNeedsRepair: "The editable 3D mesh was created, but it is open and not ready to print. Try capping simple flat openings or edit the shape, then check it again.",
    generatedMeshError: "Local reconstruction failed:", meshRendererUnavailable: "This browser could not render the solid mesh:", cpuProcessing: "Processed on the CPU.",
    cpuFallback: "GPU memory was insufficient; completed on the CPU.", gpuProcessing: "Processed on the GPU.",
    stlMeshNeedsRepair: "The generated mesh is not closed; STL export stays disabled until it is repaired.",
    photoMeshLabel: "Photo relief", photoWidth: "Model width (mm)", photoHeight: "Model height (mm)",
    photoRelief: "Relief height (mm)", photoBase: "Base thickness (mm)", photoContrast: "Detail contrast",
    photoInvert: "Invert raised areas", photoControls: "Print settings", exportStl: "Export printable STL",
    clearPhoto: "Hide source photo", vertices: "vertices", photoReady: "This is only a 2.5D relief preview; use local reconstruction to create a TripoSR model.",
    partAdded: "Part added.", partDuplicated: "Part duplicated.", partDeleted: "Part deleted.", sceneReady: "The scene is editable. Select any part to reshape or move it, or add and remove parts.", transformLimit: "Position must be within ±1000 mm, rotation within ±3600°, and scale above 0 up to 100.",
    modelImported: "Model parts added to the scene:", objImportError: "Could not import model:",
    photoBadType: "Choose a JPEG, PNG, or WebP image no larger than 20 MB.",
    photoTooLarge: "Image resolution exceeds the safe limit (12 megapixels). Choose a smaller image.",
    photoDecodeError: "The image could not be read. Try another image file.",
    stlReady: "STL exported in millimeters. Check its size and orientation in your slicer before printing.",
    stlError: "Could not prepare a valid STL file.", photoFileLimit: "Image up to 20 MB",
    photoWidthValue: "Width", photoHeightValue: "Height", photoReliefValue: "Relief", photoBaseValue: "Base thickness",
    meshStatus: "Mesh status",
    sandboxTitle: "Run code in an isolated container",
    sandboxIntro: "Execution is optional and disabled by default. It needs Docker, a preloaded image, and owner approval.",
    sandboxCodeNote: "Writing or generating code in chat does not run it. Review the source above; Run asks for confirmation, then runs it once in local Docker with no network or mounted host files.",
    sandboxConfirm: "Run the exact code shown above once in an isolated local Docker container? It will have no Internet connection and no mounted files from your device.",
    sandboxRunning: "Running the approved source in local Docker…",
    sandboxResultSource: "Source: output from the local Docker container. This result does not prove the code is correct.",
    sandboxExitCode: "Exit code", sandboxStdout: "Output", sandboxStderr: "Errors",
    sandboxNoOutput: "No output.", sandboxTimedOut: "Execution timed out.",
    sqlReviewTitle: "Local SQL review",
    sqlReviewIntro: "No database connection is made. This checks the SQL text and builds an EXPLAIN template for one SELECT; it does not execute it.",
    sqlQueryLabel: "SQL query", sqlDialectLabel: "Database engine", sqlReviewButton: "Review and build EXPLAIN",
    sqlReviewEligible: "This looks like one SELECT statement eligible for static review.",
    sqlReviewBlocked: "No EXPLAIN template was created:", sqlExplainTemplate: "Unexecuted EXPLAIN template",
    sqlReviewWarnings: "Warnings", sqlReviewNoConnection: "No database was contacted and no SQL was executed.",
    dbPlanInput: "Paste an execution plan", dbPlanButton: "Explain plan", dbPlanTitle: "Plan observations",
    dbErrorInput: "Paste an error after removing passwords and sensitive data", dbErrorButton: "Explain error",
    dbErrorTitle: "General error classification", dbDiagnosticRejected: "Review could not continue:",
    diagnostic_invalid_dialect: "Choose a supported database engine.", diagnostic_empty_input: "Paste text to review.", diagnostic_input_too_long: "The input exceeds the allowed size.",
    plan_pg_seq_scan: "A sequential table scan appears. It can suit a small table or broad filter; review table size and rows after filtering.",
    plan_pg_index_scan: "An index scan appears. Review the index condition, actual row count, and cost of fetching remaining columns.",
    plan_pg_disk_sort: "The sort used temporary disk space; inspect data volume, plan ordering, and memory settings carefully.",
    plan_actual_metrics: "The text includes actual measurements. Compare rows, timing, and repeated nodes with the plan estimates.",
    plan_estimated_metrics: "The text includes estimated cost or rows; estimates depend on statistics and may differ from reality.",
    plan_mysql_full_scan: "The access type indicates reading every table row; this can suit a small table, otherwise review the index and predicate.",
    plan_mysql_temp_table: "The plan indicates a temporary table; review grouping, sorting, and data volume.",
    plan_mysql_filesort: "The plan indicates an extra sort; review result ordering and available indexes.",
    plan_mysql_index: "The plan indicates index use; compare examined and matching rows in the original output.",
    plan_sqlite_scan: "A sequential SQLite scan appears; it can suit a small table, otherwise review the predicate and index.",
    plan_sqlite_index_search: "An indexed SQLite search appears; check index column order and the search predicate.",
    plan_sqlite_temp_btree: "The plan uses a temporary B-tree; review sorting or grouping and index fit.",
    plan_unrecognized: "No recognized operators were found in this text; provide the complete plan and check the engine version.",
    plan_offline_caveat: "This is a heuristic reading of the pasted text only, with no engine, schema, or data access. It does not run the query or prove the plan is correct.",
    error_unique: "A value conflicts with a unique constraint. Check the existing row and input key before retrying.",
    error_foreign_key: "A foreign key relationship failed. Check that the parent row exists or find referencing rows.",
    error_missing_table: "The engine cannot find the named table or relation. Check schema, database, and spelling.",
    error_missing_column: "The engine cannot find the named column. Check schema, aliases, and migration version.",
    error_syntax: "The engine reported a syntax error. Check the reported position, functions, and engine-version keywords.",
    error_cancelled: "The operation was cancelled or reached a stop limit. Check why it stopped and the timeout before retrying.",
    error_deadlock: "A deadlock occurred. Review row update order and concurrent transactions before changing anything.",
    error_serialization: "A concurrent change caused a serialization failure. Review isolation and retry only under your application policy.",
    error_lock_timeout: "Waiting for a lock timed out. Check long-running transactions and active locks.",
    error_authentication: "Authentication or permission failed. Check the account and grants locally; do not share its password.",
    error_connection: "The connection could not be opened or was lost. Check the service, address, port, and local engine logs.",
    error_unknown: "No known code matched. Keep a redacted full message and check the engine code and version.",
    error_offline_followup: "Guidance is based only on the pasted error text; no connection was made and no server or model received it. Do not include secrets or real data.",
    language: "Language", runCode: "Run once in sandbox", adminTitle: "Owner settings",
    accountsTitle: "Member accounts", accountsIntro: "Each member has private chats, projects, and files. Members cannot access owner settings.",
    accountName: "Display name", accountUsername: "Username (3–40 English letters or numbers)", accountPassword: "Password (at least 12 characters)",
    databaseProfilesTitle: "Database connection profiles", databaseProfilesNote: "Profiles are stored locally and restricted to a loopback host. Use a database account already granted read-only privileges. The app does not connect or execute queries yet.",
    databaseProfileName: "Profile name", databaseEngine: "Engine", databaseName: "Database name", databasePort: "Local port",
    databaseUsername: "Read-only database user", databasePassword: "Database password", databaseSaveProfile: "Save profile locally",
    databaseDelete: "Delete profile", databaseDeleteConfirm: "Delete this database connection profile?", databaseProfilesSaved: "Profile saved locally.",
    databaseRunSectionTitle: "SQL review and approval requests",
    databaseRunSectionNote: "The request stores the query encrypted locally. Approval records your consent only; there is no database connection or execution yet.",
    databaseRunProfile: "Database profile", databaseRunChooseProfile: "Choose a profile", databaseRunSql: "SELECT query to review",
    databaseRunRequestReason: "Reason for requesting review", databaseRunSubmit: "Create an unexecuted request", databaseRunQueued: "Request saved for review; SQL was not executed.",
    databaseRunPending: "Awaiting owner approval", databaseRunApprovedNotRun: "Approved; not executed", databaseRunCancelled: "Cancelled before execution", databaseRunUnknown: "Unknown status",
    databaseRunApprove: "Approve (does not run)", databaseRunCancel: "Cancel request", databaseRunApproveConfirm: "I will record my approval for this request and it will not run now. Query fingerprint: ",
    databaseRunCancelConfirm: "Cancel the request before execution?", databaseRunApprovalReason: "Reason for approval (1–300 characters)", databaseRunSqlPreview: "Encrypted saved query",
    createMember: "Create member account", memberCreated: "Member account created.", enableMember: "Enable account", disableMember: "Disable account",
    ownerRole: "Owner", memberRole: "Member", activeUser: "Active", disabledUser: "Disabled",
    adminIntro: "Owner settings; external inference is disabled, and isolated code execution requires owner approval.",
    auditTitle: "Administration change history", auditIntro: "Records operation names and scope only; rule text, file contents, and secrets are omitted. Keeps the latest 1,000 events.",
    auditRefresh: "Refresh history", auditExport: "Download JSON history", auditEmpty: "No changes yet.",
    auditActor: "By", auditScope: "Scope", auditTarget: "Item", auditProject: "Project",
    auditRule: "Rule", auditFile: "File", auditMember: "Member account", auditSettings: "Settings",
    auditRuleCreate: "Rule added", auditRuleUpdate: "Rule updated", auditRuleDelete: "Rule deleted",
    auditFileUpload: "File added to library", auditFileDelete: "File removed from library",
    auditDatabaseProfile: "Database profile", auditDatabaseProfileCreate: "Database profile saved", auditDatabaseProfileDelete: "Database profile deleted",
    auditDatabaseRun: "SQL request", auditDatabaseRunRequest: "SQL approval requested", auditDatabaseRunApprove: "SQL request approved without execution", auditDatabaseRunCancel: "SQL request cancelled",
    auditMemberCreate: "Member account created", auditMemberEnable: "Member account enabled", auditMemberDisable: "Member account disabled",
    auditRecoveryCode: "Member recovery code rotated", auditSettingsUpdate: "Owner settings changed",
    auditFieldAppearance: "Appearance", auditFieldPaidServices: "Paid provider", auditFieldSandbox: "Sandbox execution",
    auditUnknown: "Administration change",
    appearance: "Appearance", appName: "App name", accent: "Accent color",
    save: "Save settings", localOnlyTitle: "Local processing only",
    localOnlyNote: "Conversations and images go only to Ollama on this device. Abshdy rejects remote model addresses and does not store external provider keys.",
    disable: "Disable", sandboxControl: "Isolated code runner",
    approvalSandbox: "Enter the approval phrase to enable", enableSandbox: "Enable Docker sandbox",
    devices: "Devices and jobs",
    devicesLimit: "Enroll a device as an Ollama worker. Connections from other devices require HTTPS.",
    deviceInvite: "Create one-time enrollment invite", device: "Device", jobPrompt: "Task", jobAutoDevice: "Choose a local device automatically", jobAutoAssigned: "Assigned {model} to {device}.",
    sendJob: "Queue secure task",
    footer: "Local prototype · V120 foundation"
  }
};

function t(key) { return words[state.lang][key] || key; }
const workspaceLabels={locked:"workspaceLocked",thinking:"workspaceThinking",offline:"workspaceOffline",noModel:"workspaceNoModel",ready:"workspaceReady"};
function refreshWorkspace() {
  const status=workspaceStatus({authenticated:!!state.user,online:state.workspaceOnline,modelCount:state.workspaceModelCount,busy:state.busy});
  $("workspace-avatar").dataset.state=status;
  $("workspace-state").textContent=t(workspaceLabels[status]);
  $("workspace-engine").textContent=t(workspaceLabels[status]);
  $("workspace-model").textContent=state.user && state.workspaceOnline ? ($("model").value || "—") : "—";
  $("workspace-projects").textContent=state.user ? String(state.projects.length) : "—";
  $("workspace-chats").textContent=state.user ? String(state.conversations.length) : "—";
  $("workspace-admin").hidden=state.user?.role!=="owner";
}
function applyWorkspacePreferences(preferences) {
  const settings=workspacePreferences(preferences);
  $("view-home").dataset.palette=settings.palette;
  $("workspace-avatar").dataset.character=settings.avatar;
  $("workspace-avatar").dataset.motion=String(settings.motion);
  $("workspace-character").value=settings.avatar;
  $("workspace-palette").value=settings.palette;
  $("workspace-motion").checked=settings.motion;
}
function initializeWorkspace() {
  let saved;
  try { saved=safeReadPreferences(window.localStorage); } catch { saved=workspacePreferences({}); }
  applyWorkspacePreferences(saved);
  for(const id of ["workspace-character","workspace-palette","workspace-motion"]) $(id).addEventListener("change",()=>{
    const settings=workspacePreferences({avatar:$("workspace-character").value,palette:$("workspace-palette").value,motion:$("workspace-motion").checked});
    applyWorkspacePreferences(settings);
    try { safeSavePreferences(window.localStorage,settings); } catch {}
  });
  document.querySelectorAll("[data-workspace-target]").forEach(button=>button.addEventListener("click",()=>selectView(button.dataset.workspaceTarget)));
}
function applyLanguage() {
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === "ar" ? "rtl" : "ltr";
  document.querySelectorAll("[data-i18n]").forEach(node => {
    const value = t(node.dataset.i18n);
    if (value) node.textContent = value;
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach(node => {
    node.placeholder = t(node.dataset.i18nPlaceholder);
  });
  if ($("auth-screen") && !$("auth-screen").hidden) showAuth($("auth-form").dataset.setup === "true");
  if (state.image) $("image-preview").alt = t("imagePreview") + ": " + state.image.name;
  $("image-progress").setAttribute("aria-label", t("imageProgress"));
  if (state.mesh.photoSourceName) $("mesh-reference").alt = t("meshReferenceAlt") + ": " + state.mesh.photoSourceName;
  $("language-toggle").textContent = state.lang === "ar" ? "EN" : "عربي";
  updateSendButton();
  updateArchiveControls();
  syncSelectedVertexFields();
  syncSplitPrintControls();
  renderTripoSRNote();
  drawMesh();
}

function updateSendButton() {
  const button = $("send-button");
  const label = button.querySelector("[data-i18n='send']");
  if (label) label.textContent = state.busy ? t("cancel") : state.retryPending ? t("retry") : t("send");
  button.disabled = !state.busy && (!state.workspaceOnline || !$("model").value);
  button.setAttribute("aria-label", state.busy ? t("cancel") : state.retryPending ? t("retry") : t("send"));
  refreshWorkspace();
}

function setImageProgress(label, value = null) {
  const progress = $("image-progress");
  const status = $("image-progress-status");
  if (!label) {
    progress.hidden = true;
    progress.removeAttribute("value");
    status.textContent = "";
    return;
  }
  progress.hidden = false;
  if (Number.isFinite(value)) progress.value = Math.max(0, Math.min(100, value));
  else progress.removeAttribute("value");
  status.textContent = label;
}

function clearSelectedImage({ resetInput = true } = {}) {
  if (state.imagePreviewUrl) URL.revokeObjectURL(state.imagePreviewUrl);
  state.imagePreviewUrl = "";
  state.image = null;
  if (resetInput) $("image-input").value = "";
  $("file-name").textContent = "";
  $("image-preview").removeAttribute("src");
  $("image-preview").alt = "";
  $("image-preview-wrap").hidden = true;
  $("ocr-image-button").disabled = true;
  setImageProgress("");
}

function imageReadProgress() {
  let announcedStep = -1;
  return percent => {
    const step = Math.floor(percent / 25);
    setImageProgress(step > announcedStep ?
      t("imageReadProgress").replace("{percent}", String(percent)) : $("image-progress-status").textContent, percent);
    announcedStep = Math.max(announcedStep, step);
  };
}

async function api(url, options = {}) {
  const response = await fetch(url, {
    credentials: "same-origin",
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || "Request failed (" + response.status + ")");
    error.status = response.status;
    throw error;
  }
  return data;
}

function setNotice(id, message, isError = false) {
  const node = $(id);
  node.textContent = message;
  node.style.color = isError ? "var(--danger)" : "var(--accent)";
}

function showSecretCode(title, description, code) {
  $("secret-code-title").textContent = title;
  $("secret-code-description").textContent = description;
  $("secret-code-value").textContent = String(code || "");
  const dialog = $("secret-code-dialog");
  if (typeof dialog.showModal === "function") dialog.showModal();
}

function showAuth(setup) {
  $("workspace-loading").hidden=true;
  $("auth-screen").hidden = false;
  $("app-shell").setAttribute("aria-hidden", "true");
  $("app-shell").inert=true;
  refreshWorkspace();
  $("auth-title").textContent = setup ? (state.lang === "ar" ? "أنشئ حساب المالك" : "Create the owner account") :
    (state.lang === "ar" ? "أهلاً بيك" : "Welcome back");
  $("auth-description").textContent = setup ?
    (state.lang === "ar" ? "الحساب الأول هو حساب المالك. اكتب اسم العرض واسم الدخول فقط؛ كلمة المرور متوقفة مؤقتًا في خطوة الإنشاء." : "The first account is the owner. Enter a display name and username; password entry is temporarily disabled during setup.") :
    (state.lang === "ar" ? "اكتب اسم الدخول وكلمة المرور للوصول إلى بيانات حسابك." : "Enter your username and password to access your account.");
  $("username-field").hidden = false;
  $("username-label").textContent = state.lang === "ar" ? "اسم الدخول" : "Username";
  $("auth-username").autocomplete = "username";
  $("auth-username").minLength = 3;
  $("name-field").hidden = !setup;
  $("name-label").textContent = state.lang === "ar" ? "اسم العرض" : "Display name";
  $("auth-password-field").hidden = setup;
  $("auth-password").required = !setup;
  $("auth-password").autocomplete = "current-password";
  $("auth-password").minLength = setup ? 0 : 12;
  $("auth-password-label").textContent = state.lang === "ar" ? "كلمة المرور" : "Password";
  $("auth-password-hint").hidden = setup;
  $("auth-password-hint").textContent = t("signInPasswordHint");
  $("auth-password").type = "password";
  $("toggle-auth-password").hidden = setup;
  $("toggle-auth-password").textContent = t("showPassword");
  $("auth-submit").textContent = setup ? (state.lang === "ar" ? "إنشاء الحساب" : "Create account") :
    (state.lang === "ar" ? "دخول" : "Sign in");
  $("auth-form").dataset.setup = setup ? "true" : "false";
  $("auth-form").hidden = false;
  $("recovery-form").hidden = true;
  $("show-recovery").hidden = setup;
}

async function initializeAuth() {
  const me = await api("/api/auth/me");
  if (!me.authenticated) {
    showAuth(me.setupRequired);
    return false;
  }
  $("workspace-loading").hidden=true;
  $("auth-screen").hidden = true;
  $("app-shell").removeAttribute("aria-hidden");
  $("app-shell").inert=false;
  state.user = me.user;
  $("admin-tab").hidden = me.user.role !== "owner";
  selectView("home");
  refreshWorkspace();
  return true;
}

$("auth-form").addEventListener("submit", async event => {
  event.preventDefault();
  const setup = $("auth-form").dataset.setup === "true";
  const body = { username: $("auth-username").value };
  if (setup) body.name = $("auth-name").value || "Owner";
  else body.password = $("auth-password").value;
  $("auth-submit").disabled = true;
  try {
    const result = await api(setup ? "/api/auth/setup" : "/api/auth/login", {
      method: "POST", body: JSON.stringify(body)
    });
    $("auth-username").value = "";
    $("auth-password").value = "";
    $("auth-name").value = "";
    setNotice("auth-notice", "");
    await initializeAuth();
    await loadProjects();
    await loadConversations();
    await refreshStatus();
    if (setup && result.recoveryCode) showSecretCode(t("ownerRecoveryTitle"), t(result.passwordlessSetup ? "ownerPasswordlessRecoveryDescription" : "ownerRecoveryDescription"), result.recoveryCode);
  } catch (error) {
    setNotice("auth-notice", error.message, true);
  } finally {
    $("auth-submit").disabled = false;
  }
});

$("toggle-auth-password").addEventListener("click", () => {
  const input = $("auth-password");
  const showing = input.type === "text";
  input.type = showing ? "password" : "text";
  $("toggle-auth-password").textContent = t(showing ? "showPassword" : "hidePassword");
  input.focus();
});

$("show-recovery").addEventListener("click", () => {
  $("recovery-username").value = $("auth-username").value;
  $("auth-form").hidden = true;
  $("show-recovery").hidden = true;
  $("recovery-form").hidden = false;
  setNotice("auth-notice", "");
});
$("cancel-recovery").addEventListener("click", () => {
  $("recovery-form").reset();
  $("recovery-form").hidden = true;
  $("auth-form").hidden = false;
  $("show-recovery").hidden = false;
  setNotice("auth-notice", "");
});
$("recovery-form").addEventListener("submit", async event => {
  event.preventDefault();
  const submit = $("recovery-form").querySelector("button[type=submit]");
  submit.disabled = true;
  try {
    const result = await api("/api/auth/recover", {
      method: "POST",
      body: JSON.stringify({
        username: $("recovery-username").value,
        recoveryCode: $("recovery-code").value,
        newPassword: $("recovery-new-password").value
      })
    });
    $("recovery-form").reset();
    showSecretCode(t("recoveryResultTitle"), t("recoveryResultDescription"), result.recoveryCode);
  } catch (error) {
    setNotice("auth-notice", error.message, true);
  } finally {
    submit.disabled = false;
  }
});

async function refreshStatus() {
  try {
    const data = await api("/api/status");
    state.hardware = data.hardware;
    const hardware = data.hardware;
    const graphics = hardware.graphics;
    let graphicsText = "";
    if (graphics?.vendor === "apple") {
      graphicsText = graphics.unifiedMemoryGb ?
        (state.lang === "ar" ? " · Apple Silicon، ذاكرة موحدة " : " · Apple Silicon, unified memory ") + graphics.unifiedMemoryGb + " GB" :
        " · Apple Silicon";
    } else if (graphics?.vendor === "amd") {
      graphicsText = " · AMD" + (graphics.reportedVramGb ?
        (state.lang === "ar" ? "، VRAM حسب التعريف " : ", driver-reported VRAM ") + graphics.reportedVramGb + " GB" : "");
    }
    $("hardware-pill").textContent =
      hardware.profile + " · " + hardware.cpuThreads + (state.lang === "ar" ? " خيط CPU" : " CPU threads") +
      " · " + hardware.totalRamGb + (state.lang === "ar" ? " جيجابايت RAM" : " GB RAM") +
      (hardware.memorySource === "container" ? (state.lang === "ar" ? " (حد الحاوية)" : " (container limit)") : "") +
      (hardware.vramGb ? " · " + hardware.vramGb + (state.lang === "ar" ? " جيجابايت VRAM" : " GB VRAM") : "") + graphicsText;
    const dot = $("status").parentElement;
    const hasModels = data.models.length > 0;
    state.workspaceOnline=data.online===true;
    state.workspaceModelCount=data.models.length;
    dot.classList.toggle("online", data.online && hasModels);
    dot.classList.toggle("error", !data.online || !hasModels);
    $("status").textContent = !data.online ? t("ollamaOffline") :
      hasModels ? t("modelOnline") : t("ollamaNoModels");
    const modelSelect = $("model");
    const current = modelSelect.value;
    modelSelect.replaceChildren();
    if (!data.models.length) {
      const option = new Option(state.lang === "ar" ? "شغّل Ollama وثبّت موديلًا" : "Start Ollama and install a model", "");
      modelSelect.add(option);
    } else {
      data.models.forEach(item => modelSelect.add(new Option(item.name, item.name)));
      const selection = resolveModelSelection({
        models: data.models, preferredModel: state.preferredModel,
        currentModel: current, recommendation: data.recommendation
      });
      if (state.preferredModel && !selection.preferredModelAvailable) {
        state.preferredModel = "";
        try { localStorage.removeItem("abshdy.preferredModel"); } catch {}
      }
      state.modelSelectionSource = selection.source;
      modelSelect.value = selection.model;
    }
    const fit = data.recommendationFit || {};
    const fitBasis = fit.basis === "gpu-vram" ? (state.lang === "ar" ? "ذاكرة كارت الشاشة VRAM" : "GPU VRAM") :
      fit.basis === "system-ram" ? (state.lang === "ar" ? "ذاكرة الجهاز RAM" : "system RAM") :
      (state.lang === "ar" ? "موارد غير مكتملة" : "unknown resources");
    const selectedLabel = state.modelSelectionSource === "user" ?
      (state.lang === "ar" ? "اختيارك اليدوي" : "your saved choice") :
      state.modelSelectionSource === "current" ?
      (state.lang === "ar" ? "اختيارك الحالي" : "your current choice") :
      (state.lang === "ar" ? "الترشيح التلقائي" : "automatic suggestion");
    $("model-note").textContent = !data.online ? t("ollamaOfflineHint") :
      !hasModels ? t("ollamaNoModelsHint") : data.recommendation ?
        (state.lang === "ar" ?
          "الترشيح: " + data.recommendation + " حسب " + fitBasis + "، مع هامش أمان " + (fit.headroomPercent ?? 0) +
          "%. المحدد: " + (modelSelect.value || "—") + " (" + selectedLabel + "). الترشيح تقريبي واختيارك اليدوي له الأولوية." :
          "Suggested: " + data.recommendation + " based on " + fitBasis + " with " + (fit.headroomPercent ?? 0) +
          "% headroom. Selected: " + (modelSelect.value || "—") + " (" + selectedLabel + "). This is advisory; your manual choice wins.") :
        (state.lang === "ar" ?
          "لا يوجد ترشيح ضمن حد الذاكرة المحافظ؛ يمكنك اختيار أي موديل مثبت يدويًا." :
          "No installed model fits the conservative memory estimate; you can still choose any installed model manually.");
    const resetModelChoice = $("model-use-recommendation");
    if (resetModelChoice) {
      resetModelChoice.hidden = !state.preferredModel || !data.recommendation;
      resetModelChoice.textContent = state.lang === "ar" ? "استخدم الترشيح" : "Use suggestion";
    }
    renderTripoSRNote();
    document.documentElement.style.setProperty("--accent", data.settings.accent || "#72d9d1");
    document.title = data.settings.appName || "Abshdy AI";
    if (state.user?.role === "owner") $("admin-tab").hidden = false;
    $("refresh-status").setAttribute("aria-label", t("refreshStatus"));
    updateSendButton();
  } catch (error) {
    state.workspaceOnline=false;
    state.workspaceModelCount=0;
    $("model").replaceChildren(new Option(state.lang==="ar"?"المحرك غير متصل":"Engine offline",""));
    $("status").textContent = state.lang === "ar" ? "الخادم غير متصل" : "Server offline";
    $("status").parentElement.classList.remove("online");
    $("status").parentElement.classList.add("error");
    $("model-note").textContent = t("ollamaOfflineHint");
    updateSendButton();
  }
}

$("model").addEventListener("change", () => {
  state.preferredModel = $("model").value;
  try {
    if (state.preferredModel) localStorage.setItem("abshdy.preferredModel", state.preferredModel);
    else localStorage.removeItem("abshdy.preferredModel");
  } catch {}
  state.modelSelectionSource = "user";
  updateSendButton();
  refreshStatus();
});
$("model-use-recommendation").addEventListener("click", () => {
  state.preferredModel = "";
  state.modelSelectionSource = "recommendation";
  try { localStorage.removeItem("abshdy.preferredModel"); } catch {}
  $("model").value = "";
  refreshStatus();
});

async function loadConversations() {
  if (!state.user) return;
  const projectFilter = encodeURIComponent(state.currentProjectId || "all");
  const data = await api("/api/conversations?projectId=" + projectFilter + "&archived=" + String(state.showArchived));
  state.conversations = data.conversations;
  refreshWorkspace();
  const list = $("conversation-list");
  $("conversation-list-label").textContent = t(state.showArchived ? "archivedChats" : "recent");
  updateArchiveControls();
  list.replaceChildren();
  const search = $("conversation-search").value.trim().toLocaleLowerCase();
  state.conversations.filter(item => !search || item.title.toLocaleLowerCase().includes(search)).forEach(item => {
    const button = document.createElement("button");
    button.className = "conversation-item" + (item.id === state.currentId ? " active" : "");
    button.type = "button";
    button.title = item.title;
    button.textContent = item.title || (state.lang === "ar" ? "محادثة جديدة" : "New conversation");
    button.onclick = () => openConversation(item.id);
    list.append(button);
  });
  updateConversationActions();
}

function renderProjectOptions() {
  const select = $("project-select");
  select.replaceChildren(new Option(t("allProjects"), "all"), new Option(t("noProject"), "none"),
    ...state.projects.map(project => new Option(project.name, project.id)));
  if (state.currentProjectId !== "all" && state.currentProjectId !== "none" &&
      !state.projects.some(project => project.id === state.currentProjectId)) state.currentProjectId = "all";
  select.value = state.currentProjectId;
  renderLibraryScopeOptions();
}

function renderLibraryScopeOptions() {
  ["library-scope", "rule-scope"].forEach(id => {
    const select = $(id);
    if (!select) return;
    const previous = select.value;
    select.replaceChildren(new Option(t("globalScope"), "global"),
      ...state.projects.map(project => new Option(project.name, project.id)));
    const preferred = previous || (state.currentProjectId !== "all" && state.currentProjectId !== "none" ?
      state.currentProjectId : "global");
    select.value = [...select.options].some(option => option.value === preferred) ? preferred : "global";
  });
}

async function loadProjects() {
  if (!state.user) return;
  const data = await api("/api/projects");
  state.projects = data.projects;
  refreshWorkspace();
  renderProjectOptions();
}

function scopeLabel(projectId) {
  return projectId ? state.projects.find(project => project.id === projectId)?.name || t("projectLabel") : t("globalLabel");
}

async function saveRuleText(content) {
  const projectId = state.currentProjectId !== "all" && state.currentProjectId !== "none" ?
    state.currentProjectId : null;
  await api("/api/library/rules", {
    method: "POST", body: JSON.stringify({ content, projectId })
  });
  alert(t("ruleSaved") + " · " + scopeLabel(projectId));
  if (state.view === "library") await loadLibrary();
}

async function loadLibrary() {
  if (!state.user) return;
  renderLibraryScopeOptions();
  const scope = encodeURIComponent($("library-scope").value || "global");
  const data = await api("/api/library?projectId=" + scope);
  const files = $("library-files");
  files.replaceChildren();
  data.files.forEach(file => {
    const entry = document.createElement("div");
    entry.className = "library-entry";
    const link = document.createElement("a");
    link.href = "/api/library/files/" + encodeURIComponent(file.id);
    link.textContent = file.name;
    const detail = document.createElement("small");
    detail.textContent = scopeLabel(file.projectId) + " · " + Math.ceil(file.size / 1024) + " KB";
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "quiet danger-button";
    remove.textContent = t("deleteFile");
    remove.addEventListener("click", () => deleteLibraryFile(file).catch(error => alert(error.message)));
    entry.append(link, detail, remove);
    files.append(entry);
  });
  const rules = $("library-rules");
  rules.replaceChildren();
  data.rules.forEach(rule => {
    const entry = document.createElement("div");
    entry.className = "library-entry";
    const content = document.createElement("p");
    content.textContent = rule.content;
    const detail = document.createElement("small");
    detail.textContent = scopeLabel(rule.projectId);
    const actions = document.createElement("div");
    actions.className = "library-actions";
    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "quiet";
    edit.textContent = t("editRule");
    edit.addEventListener("click", () => editLibraryRule(rule).catch(error => alert(error.message)));
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "quiet danger-button";
    remove.textContent = t("deleteRule");
    remove.addEventListener("click", () => deleteLibraryRule(rule).catch(error => alert(error.message)));
    actions.append(edit, remove);
    entry.append(content, detail, actions);
    rules.append(entry);
  });
}

async function editLibraryRule(rule) {
  const content = window.prompt(t("editRulePrompt"), rule.content);
  if (content === null || !content.trim()) return;
  await api("/api/library/rules/" + encodeURIComponent(rule.id), {
    method: "PATCH", body: JSON.stringify({ content: content.trim() })
  });
  await loadLibrary();
}

async function deleteLibraryRule(rule) {
  if (!window.confirm(t("confirmDeleteRule"))) return;
  await api("/api/library/rules/" + encodeURIComponent(rule.id), { method: "DELETE" });
  await loadLibrary();
}

async function deleteLibraryFile(file) {
  if (!window.confirm(t("confirmDeleteFile") + " · " + file.name)) return;
  await api("/api/library/files/" + encodeURIComponent(file.id), { method: "DELETE" });
  await loadLibrary();
}

async function changeProjectScope(value) {
  state.currentProjectId = value;
  if (state.currentId && value !== "all") {
    const projectId = value === "none" ? null : value;
    const data = await api("/api/conversations/" + encodeURIComponent(state.currentId), {
      method: "PATCH", body: JSON.stringify({ projectId })
    });
    state.currentUpdatedAt = data.conversation.updatedAt;
  }
  await loadConversations();
  renderProjectOptions();
}

async function searchLibrary(query) {
  const scope = encodeURIComponent(state.currentProjectId || "all");
  const data = await api("/api/search?q=" + encodeURIComponent(query) + "&projectId=" + scope);
  const results = $("library-results");
  results.replaceChildren();
  for (const rule of data.rules) {
    const entry = document.createElement("div");
    entry.className = "library-entry";
    const text = document.createElement("p");
    text.textContent = rule.content;
    const detail = document.createElement("small");
    detail.textContent = t("rules") + " · " + scopeLabel(rule.projectId);
    entry.append(text, detail);
    results.append(entry);
  }
  for (const file of data.files) {
    const entry = document.createElement("div");
    entry.className = "library-entry";
    const link = document.createElement("a");
    link.href = "/api/library/files/" + encodeURIComponent(file.id);
    link.textContent = file.name;
    const excerpt = document.createElement("p");
    excerpt.textContent = file.excerpt;
    entry.append(link, excerpt);
    results.append(entry);
  }
  for (const hit of data.conversations) {
    const entry = document.createElement("div");
    entry.className = "library-entry";
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = hit.title + " · " + hit.role;
    button.addEventListener("click", async () => {
      selectView("chat");
      await openConversation(hit.conversationId);
    });
    const excerpt = document.createElement("p");
    excerpt.textContent = hit.excerpt;
    entry.append(button, excerpt);
    results.append(entry);
  }
  if (!data.files.length && !data.rules.length && !data.conversations.length) {
    const empty = document.createElement("p");
    empty.className = "small-note";
    empty.textContent = t("noSearchResults");
    results.append(empty);
  }
}

function updateArchiveControls() {
  const toggle = $("toggle-archived");
  toggle.textContent = t(state.showArchived ? "showRecent" : "showArchived");
  toggle.setAttribute("aria-pressed", String(state.showArchived));
  const archive = $("archive-current");
  archive.textContent = t(state.currentArchivedAt ? "restoreChat" : "archiveChat");
  archive.setAttribute("aria-pressed", String(Boolean(state.currentArchivedAt)));
}

function updateConversationActions() {
  const disabled = !state.currentId;
  ["rename-current", "export-current", "transfer-export", "delete-current", "archive-current"].forEach(id => { $(id).disabled = disabled; });
  updateArchiveControls();
}

async function openConversation(id) {
  const data = await api("/api/conversations/" + encodeURIComponent(id));
  state.currentId = id;
  state.currentUpdatedAt = data.conversation.updatedAt;
  state.currentProjectId = data.conversation.projectId || "none";
  state.currentContinuation = data.conversation.continuedFrom || null;
  state.currentArchivedAt = data.conversation.archivedAt || null;
  renderProjectOptions();
  renderMessages(data.conversation.messages, state.currentContinuation);
  updateConversationActions();
  await loadConversations();
}

async function syncCurrentConversation() {
  if (state.syncingConversation || state.busy || state.view !== "chat" || document.visibilityState !== "visible") return;
  state.syncingConversation = true;
  const id = state.currentId;
  try {
    if (!id) {
      await loadConversations();
      return;
    }
    const data = await api("/api/conversations/" + encodeURIComponent(id));
    if (state.currentId !== id || data.conversation.updatedAt <= (state.currentUpdatedAt || "")) return;
    const messages = $("messages");
    const previousScrollTop = messages.scrollTop;
    const followsLatest = messages.scrollHeight - previousScrollTop - messages.clientHeight <= 48;
    state.currentUpdatedAt = data.conversation.updatedAt;
    state.currentContinuation = data.conversation.continuedFrom || null;
    state.currentArchivedAt = data.conversation.archivedAt || null;
    updateConversationActions();
    renderMessages(data.conversation.messages, state.currentContinuation);
    if (!followsLatest) messages.scrollTop = previousScrollTop;
    await loadConversations();
  } catch (error) {
    if (error.status === 404 && state.currentId === id) {
      state.currentId = null;
      state.currentUpdatedAt = null;
      state.currentContinuation = null;
      state.currentArchivedAt = null;
      renderMessages([]);
      updateConversationActions();
      await loadConversations();
    }
  } finally {
    state.syncingConversation = false;
  }
}

window.setInterval(() => { void syncCurrentConversation(); }, 15000);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") void syncCurrentConversation();
});

function renderMessages(messages, continuation = state.currentContinuation) {
  const container = $("messages");
  container.replaceChildren();
  if (continuation) {
    const note = document.createElement("aside");
    note.className = "continuation-note";
    const heading = document.createElement("strong");
    heading.textContent = t("continuedFrom") + continuation.title;
    note.append(heading);
    if (continuation.omittedMessages || continuation.truncatedContent) {
      const details = document.createElement("span");
      details.textContent = t("continuationDetails");
      note.append(details);
    }
    if (continuation.imagesNotCopied) {
      const media = document.createElement("span");
      media.textContent = t("continuationMediaOmitted");
      note.append(media);
    }
    container.append(note);
  }
  if (!messages.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.innerHTML = '<div class="empty-orbit">✳</div><p></p><small></small>';
    empty.querySelector("p").textContent = t("empty");
    empty.querySelector("small").textContent = t("localNote");
    container.append(empty);
    return;
  }
  for (const item of messages) {
    const bubble = document.createElement("article");
    bubble.className = "message " + item.role;
    const role = document.createElement("div");
    role.className = "message-role";
    role.textContent = item.role === "user" ? (state.lang === "ar" ? "أنت" : "You") :
      (state.lang === "ar" ? "أبشدي" : "Abshdy");
    const content = document.createElement("div");
    content.className = "message-content";
    content.dir = "auto";
    content.textContent = item.content;
    bubble.append(role, content);
    if (item.role === "user" && item.content) {
      const saveRule = document.createElement("button");
      saveRule.className = "quiet save-rule-button";
      saveRule.type = "button";
      saveRule.textContent = t("saveRule");
      saveRule.addEventListener("click", () => saveRuleText(item.content).catch(error => alert(error.message)));
      bubble.append(saveRule);
    }
    if (item.attachment) {
      const attachment = document.createElement("span");
      attachment.className = "attachment-chip";
      attachment.textContent = "▧ " + item.attachment.name;
      bubble.append(attachment);
    }
    container.append(bubble);
  }
  container.scrollTop = container.scrollHeight;
}

function appendLiveMessage(role, value, attachmentName) {
  const container = $("messages");
  if (container.querySelector(".empty-state")) container.replaceChildren();
  const bubble = document.createElement("article");
  bubble.className = "message " + role;
  const roleLabel = document.createElement("div");
  roleLabel.className = "message-role";
  roleLabel.textContent = role === "user" ? (state.lang === "ar" ? "أنت" : "You") :
    (state.lang === "ar" ? "أبشدي" : "Abshdy");
  const content = document.createElement("div");
  content.className = "message-content";
  content.dir = "auto";
  content.textContent = value;
  bubble.append(roleLabel, content);
  if (role === "user" && value) {
    const saveRule = document.createElement("button");
    saveRule.className = "quiet save-rule-button";
    saveRule.type = "button";
    saveRule.textContent = t("saveRule");
    saveRule.addEventListener("click", () => saveRuleText(value).catch(error => alert(error.message)));
    bubble.append(saveRule);
  }
  if (attachmentName) {
    const attachment = document.createElement("span");
    attachment.className = "attachment-chip";
    attachment.textContent = "▧ " + attachmentName;
    bubble.append(attachment);
  }
  container.append(bubble);
  container.scrollTop = container.scrollHeight;
  return content;
}

async function streamMessage(url, body, signal, onDelta) {
  const response = await fetch(url, {
    method: "POST", credentials: "same-origin", signal,
    headers: { "Content-Type": "application/json", "Accept": "text/event-stream" },
    body: JSON.stringify(body)
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const error = new Error(data.error || "Request failed (" + response.status + ")");
    error.status = response.status;
    error.contextLimit = Boolean(data.contextLimit);
    throw error;
  }
  if (!response.body) throw new Error("Streaming is not available in this browser.");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finalMessage = null;
  const handleFrame = frame => {
    const dataLine = frame.split(/\r?\n/).find(line => line.startsWith("data:"));
    if (!dataLine) return;
    let data;
    try { data = JSON.parse(dataLine.slice(5).trim()); } catch { return; }
    if (data.type === "delta" && typeof data.text === "string") onDelta(data.text);
    if (data.type === "done") finalMessage = data.message || null;
    if (data.type === "error") {
      const error = new Error(data.error || "Model request failed.");
      error.contextLimit = Boolean(data.contextLimit);
      throw error;
    }
  };
  try {
    while (true) {
      const { value, done } = await reader.read();
      buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
      let boundary;
      while ((boundary = buffer.indexOf("\n\n")) >= 0) {
        handleFrame(buffer.slice(0, boundary));
        buffer = buffer.slice(boundary + 2);
      }
      if (done) break;
    }
    if (buffer.trim()) handleFrame(buffer);
  } finally {
    reader.releaseLock();
  }
  if (!finalMessage) throw new Error("The response ended before it was complete.");
  return finalMessage;
}

async function startConversation() {
  const body = { title: state.lang === "ar" ? "محادثة جديدة" : "New conversation" };
  if (state.currentProjectId !== "all" && state.currentProjectId !== "none") {
    body.projectId = state.currentProjectId;
  }
  const data = await api("/api/conversations", {
    method: "POST", body: JSON.stringify(body)
  });
  state.currentId = data.conversation.id;
  state.currentUpdatedAt = data.conversation.updatedAt;
  state.currentProjectId = data.conversation.projectId || "none";
  state.currentContinuation = null;
  state.currentArchivedAt = null;
  state.showArchived = false;
  renderProjectOptions();
  renderMessages([], null);
  updateConversationActions();
  await loadConversations();
}

async function continueCurrentConversation() {
  if (!state.currentId) return;
  const source = state.conversations.find(item => item.id === state.currentId);
  const prefix = state.lang === "ar" ? "متابعة: " : "Continue: ";
  const data = await api("/api/conversations/" + encodeURIComponent(state.currentId) + "/continue", {
    method: "POST",
    body: JSON.stringify({ title: (prefix + (source?.title || "")).slice(0, 80) })
  });
  const conversation = data.conversation;
  state.currentId = conversation.id;
  state.currentUpdatedAt = conversation.updatedAt;
  state.currentProjectId = conversation.projectId || "none";
  state.currentContinuation = conversation.continuedFrom || null;
  state.currentArchivedAt = conversation.archivedAt || null;
  state.showArchived = false;
  state.retryPending = false;
  state.lastRequest = null;
  $("prompt").value = "";
  clearSelectedImage();
  renderProjectOptions();
  renderMessages(conversation.messages, state.currentContinuation);
  updateConversationActions();
  await loadConversations();
  $("prompt").focus();
}

$("project-select").addEventListener("change", () => {
  changeProjectScope($("project-select").value).catch(error => alert(error.message));
});
$("create-project").addEventListener("click", async () => {
  const name = window.prompt(t("projectNamePrompt"));
  if (!name || !name.trim()) return;
  try {
    const data = await api("/api/projects", { method: "POST", body: JSON.stringify({ name }) });
    await loadProjects();
    state.currentProjectId = data.project.id;
    renderProjectOptions();
    if (state.currentId) {
      const updated = await api("/api/conversations/" + encodeURIComponent(state.currentId), {
        method: "PATCH", body: JSON.stringify({ projectId: data.project.id })
      });
      state.currentUpdatedAt = updated.conversation.updatedAt;
    }
    await loadConversations();
  } catch (error) { alert(error.message); }
});
$("library-scope").addEventListener("change", () => loadLibrary().catch(error => alert(error.message)));
$("save-rule").addEventListener("click", async () => {
  const content = $("rule-content").value.trim();
  if (!content) return;
  const scope = $("rule-scope").value;
  try {
    await api("/api/library/rules", {
      method: "POST",
      body: JSON.stringify({ content, projectId: scope === "global" ? null : scope })
    });
    $("library-scope").value = scope;
    $("rule-content").value = "";
    await loadLibrary();
    alert(t("ruleSaved"));
  } catch (error) { alert(error.message); }
});
$("upload-library-file").addEventListener("click", async () => {
  const file = $("library-file-input").files[0];
  if (!file) return;
  if (file.size > 8 * 1024 * 1024) {
    alert(state.lang === "ar" ? "الملف أكبر من 8 ميجابايت." : "File exceeds 8 MB.");
    return;
  }
  const scope = $("library-scope").value;
  try {
    const data = await readImage(file);
    await api("/api/library/files", {
      method: "POST",
      body: JSON.stringify({
        name: file.name, mimeType: file.type || "application/octet-stream",
        data, projectId: scope === "global" ? null : scope
      })
    });
    $("library-file-input").value = "";
    await loadLibrary();
    alert(t("fileSaved"));
  } catch (error) { alert(error.message); }
});
$("library-search-form").addEventListener("submit", async event => {
  event.preventDefault();
  try { await searchLibrary($("library-query").value.trim()); }
  catch (error) { alert(error.message); }
});

$("new-chat").addEventListener("click", () => startConversation().catch(error => alert(error.message)));
$("messages").addEventListener("click", event => {
  const button = event.target.closest(".continue-conversation");
  if (button) continueCurrentConversation().catch(error => alert(error.message));
});
$("conversation-search").addEventListener("input", () => loadConversations().catch(() => {}));
$("toggle-archived").addEventListener("click", async () => {
  state.showArchived = !state.showArchived;
  updateArchiveControls();
  try { await loadConversations(); } catch (error) { alert(error.message); }
});
$("rename-current").addEventListener("click", async () => {
  const conversation = state.conversations.find(item => item.id === state.currentId);
  const currentTitle = conversation?.title || "";
  const nextTitle = window.prompt(state.lang === "ar" ? "اسم المحادثة الجديد" : "New conversation title", currentTitle);
  if (nextTitle === null || !nextTitle.trim()) return;
  try {
    await api("/api/conversations/" + encodeURIComponent(state.currentId), {
      method: "PATCH", body: JSON.stringify({ title: nextTitle.trim() })
    });
    await loadConversations();
  } catch (error) { alert(error.message); }
});
$("archive-current").addEventListener("click", async () => {
  if (!state.currentId) return;
  try {
    const data = await api("/api/conversations/" + encodeURIComponent(state.currentId), {
      method: "PATCH", body: JSON.stringify({ archived: !state.currentArchivedAt })
    });
    state.currentArchivedAt = data.conversation.archivedAt || null;
    state.currentUpdatedAt = data.conversation.updatedAt;
    updateConversationActions();
    await loadConversations();
  } catch (error) { alert(error.message); }
});
$("delete-current").addEventListener("click", async () => {
  const approved = window.confirm(state.lang === "ar" ? "حذف هذه المحادثة نهائيًا؟" : "Delete this conversation permanently?");
  if (!approved) return;
  try {
    await api("/api/conversations/" + encodeURIComponent(state.currentId), { method: "DELETE" });
    state.currentId = null;
    state.currentContinuation = null;
    state.currentArchivedAt = null;
    renderMessages([]);
    updateConversationActions();
    await loadConversations();
  } catch (error) { alert(error.message); }
});
function askTransferPassphrase(){
  return new Promise(resolve=>{
    const dialog=document.createElement("dialog"),form=document.createElement("form");
    form.method="dialog";
    const label=document.createElement("label"),input=document.createElement("input");
    label.textContent=state.lang==="ar"?"عبارة مرور قوية 12–128 حرفًا إنجليزيًا أو رقمًا أو رمزًا":"Strong 12–128 printable ASCII passphrase";
    input.type="password";input.autocomplete="off";input.maxLength=128;input.required=true;label.append(input);
    const go=document.createElement("button");go.textContent=state.lang==="ar"?"متابعة":"Continue";
    const cancel=document.createElement("button");cancel.type="button";cancel.textContent=state.lang==="ar"?"إلغاء":"Cancel";
    let pass=null;
    form.append(label,go,cancel);dialog.append(form);document.body.append(dialog);
    form.addEventListener("submit",event=>{event.preventDefault();if(!validPassphrase(input.value)){input.setCustomValidity("12–128 printable ASCII characters");input.reportValidity();return;}pass=input.value;input.value="";dialog.close();});
    input.addEventListener("input",()=>input.setCustomValidity(""));
    cancel.onclick=()=>dialog.close();
    dialog.addEventListener("close",()=>{input.value="";dialog.remove();resolve(pass);},{once:true});
    dialog.showModal();input.focus();
  });
}
$("transfer-export").addEventListener("click",async()=>{
  if(!state.user || state.busy || !state.currentId)return;
  const id=state.currentId,userId=state.user.id;
  try{
    const {conversation}=await api("/api/conversations/"+encodeURIComponent(id));
    if(state.user?.id!==userId || state.currentId!==id || state.busy)return;
    const data=makeChatTransfer(conversation.messages);
    let pass=await askTransferPassphrase();if(pass===null)return;
    let bytes;try{bytes=await encryptChatTransfer(data,pass);}finally{pass=null;}
    if(state.user?.id!==userId || state.currentId!==id || state.busy)return;
    const link=document.createElement("a");link.href=URL.createObjectURL(new Blob([bytes],{type:"application/octet-stream"}));
    link.download="abshdy-chat.abchat";link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1500);
  }catch(error){alert(error.message);}
});
$("transfer-import").addEventListener("click",()=>{if(state.user && !state.busy)$("transfer-file").click();});
$("transfer-file").addEventListener("change",async()=>{
  const input=$("transfer-file"),file=input.files[0];input.value="";
  if(!file || !state.user || state.busy)return;
  const userId=state.user.id;
  try{
    if(file.size>MAX_ENCRYPTED_BYTES)throw Error("Chat transfer too large");
    const bytes=new Uint8Array(await file.arrayBuffer());let data;
    if(isEncryptedTransfer(bytes)){
      let pass=await askTransferPassphrase();if(pass===null)return;
      try{data=await decryptChatTransfer(bytes,pass);}finally{pass=null;}
    }else{
      if(bytes.length>MAX_TRANSFER_BYTES)throw Error("Chat transfer too large");
      if(!window.confirm(state.lang==="ar"?"ملف قديم غير مشفر. هل تثق بمصدره؟":"Unencrypted legacy file. Do you trust its source?"))return;
      data=validateChatTransfer(JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes)));
    }
    if(state.user?.id!==userId || state.busy)return;
    if(!window.confirm((state.lang==="ar"?"استيراد محادثة جديدة دون تعديل الموجودة؟ الرسائل: ":"Import as a new chat without changing existing chats? Messages: ")+data.messages.length))return;
    const result=await api("/api/conversations/import-transfer",{method:"POST",body:JSON.stringify(data)});
    if(state.user?.id===userId && !state.busy){selectView("chat");await openConversation(result.conversation.id);}
  }catch(error){alert(error.message);}
});
$("export-current").addEventListener("click", async () => {
  try {
    const data = await api("/api/conversations/" + encodeURIComponent(state.currentId));
    const conversation = data.conversation;
    const lines = ["# " + conversation.title, ""];
    conversation.messages.forEach(message => {
      lines.push("## " + (message.role === "user" ? "User" : "Abshdy"), "", message.content, "");
      if (message.attachment) lines.push("Attachment: " + message.attachment.name, "");
    });
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = (conversation.title || "abshdy-chat").replace(/[\\/:*?"<>|]/g, "-").slice(0, 64) + ".md";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1500);
  } catch (error) { alert(error.message); }
});
$("image-input").addEventListener("change", () => {
  const input = $("image-input");
  const file = input.files[0];
  clearSelectedImage({ resetInput: false });
  if (!file) {
    return;
  }
  if (file.size > 20 * 1024 * 1024) {
    clearSelectedImage();
    setNotice("admin-notice", state.lang === "ar" ? "حجم الصورة أكبر من 20 ميغابايت." : "Image exceeds 20 MB.", true);
    return;
  }
  state.image = file;
  state.imagePreviewUrl = URL.createObjectURL(file);
  $("image-preview").src = state.imagePreviewUrl;
  $("image-preview").alt = t("imagePreview") + ": " + file.name;
  $("image-preview-wrap").hidden = false;
  $("ocr-image-button").disabled = false;
  $("file-name").textContent = file.name;
  $("image-progress-status").textContent = t("imageSelected");
  if ($("mode").value !== "vision") $("mode").value = "vision";
});

$("remove-image").addEventListener("click", () => clearSelectedImage());

function readImage(file, onProgress = null) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onprogress = event => {
      if (event.lengthComputable && onProgress) onProgress(Math.round(event.loaded / event.total * 100));
    };
    reader.onload = () => {
      if (onProgress) onProgress(100);
      resolve(String(reader.result).split(",")[1]);
    };
    reader.onerror = () => reject(new Error("Could not read image."));
    reader.readAsDataURL(file);
  });
}

$("ocr-image-button").addEventListener("click", async () => {
  if (!state.image) return;
  const button = $("ocr-image-button");
  const file = state.image;
  button.disabled = true;
  button.textContent = t("ocrRunning");
  setImageProgress(t("imageReading"), 0);
  try {
    const data = await readImage(file, imageReadProgress());
    setImageProgress(t("imageOcrProgress"));
    const result = await api("/api/ocr", {
      method: "POST",
      body: JSON.stringify({ mimeType: file.type, data })
    });
    setImageProgress("");
    if (!result.text) {
      setImageProgress("");
      $("image-progress-status").textContent = t("ocrNoText");
      alert(t("ocrNoText"));
      return;
    }
    const prompt = $("prompt");
    const existing = prompt.value.trim();
    const heading = state.lang === "ar" ? "النص المستخرج من الصورة:" : "Text extracted from image:";
    const room = Math.max(0, 20000 - existing.length - heading.length - 4);
    if (!room) {
      alert(state.lang === "ar" ? "المربع ممتلئ. اختصر السؤال ثم أعد استخراج النص." : "The prompt is full. Shorten it and extract the text again.");
      return;
    }
    prompt.value = [existing, heading, result.text.slice(0, room)].filter(Boolean).join("\n\n");
    prompt.focus();
    setImageProgress("");
    $("image-progress-status").textContent = t("ocrReady");
    const engine = result.engine === "nuqta" ? "Nuqta" : "Tesseract";
    const note = state.lang === "ar"
      ? "المحرك: " + engine + (result.fallbackReason ? "\nمحرك Nuqta غير متاح؛ تم استخدام المحرك الاحتياطي." : "") + "\nراجع النص المستخرج قبل استخدامه، خصوصًا الروشتات والأرقام والجرعات."
      : "Engine: " + engine + (result.fallbackReason ? "\nNuqta unavailable; fallback engine used." : "") + "\nReview the extracted text before using it, especially prescriptions, numbers and doses.";
    alert(t("ocrReady") + "\n" + note);
  } catch (error) {
    setImageProgress("");
    $("image-progress-status").textContent = error.message;
    alert(error.message);
  }
  finally {
    button.disabled = !state.image;
    button.textContent = t("extractText");
  }
});

function getOcrBatchMime(file) {
  const extension = file.name.toLowerCase().split(".").pop();
  const byExtension = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", pdf: "application/pdf" };
  const supported = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
  const mimeType = supported.includes(file.type) ? file.type : byExtension[extension] || "";
  return supported.includes(mimeType) ? mimeType : "";
}

$("ocr-batch-input").addEventListener("change", () => {
  const input = $("ocr-batch-input");
  const files = Array.from(input.files || []);
  const status = $("ocr-batch-status");
  const invalid = files.length > 10 ? "ocrBatchLimitError" :
    files.some(file => !getOcrBatchMime(file)) ? "ocrBatchTypeError" :
    files.some(file => file.size > 20 * 1024 * 1024) ? "ocrBatchSizeError" : "";
  if (invalid) {
    input.value = "";
    $("ocr-batch-files").textContent = "";
    $("ocr-batch-button").disabled = true;
    status.textContent = t(invalid);
    return;
  }
  $("ocr-batch-files").textContent = files.map(file => file.name).join(" · ");
  $("ocr-batch-button").disabled = files.length === 0;
  status.textContent = "";
});

$("ocr-batch-button").addEventListener("click", async () => {
  const files = Array.from($("ocr-batch-input").files || []);
  if (!files.length) return;
  const button = $("ocr-batch-button");
  const input = $("ocr-batch-input");
  const status = $("ocr-batch-status");
  button.disabled = true;
  input.disabled = true;
  const output = [];
  let completedUnits = 0;
  try {
    for (let index = 0; index < files.length; index++) {
      const file = files[index];
      const mimeType = getOcrBatchMime(file);
      if (completedUnits >= 10) throw new Error(t("ocrBatchLimitError"));
      status.textContent = t("ocrBatchProgress").replace("{current}", String(index + 1)).replace("{total}", String(files.length));
      const data = await readImage(file);
      if (mimeType === "application/pdf") {
        const result = await api("/api/ocr/pdf", {
          method: "POST",
          body: JSON.stringify({ mimeType, data, pageLimit: 10 - completedUnits })
        });
        completedUnits += result.pageCount;
        for (const page of result.pages) {
          if (page.text) output.push("[" + file.name + " · " + (state.lang === "ar" ? "صفحة " : "page ") + page.page + "]\n" + page.text);
        }
      } else {
        const result = await api("/api/ocr", {
          method: "POST",
          body: JSON.stringify({ mimeType, data })
        });
        completedUnits++;
        if (result.text) output.push("[" + file.name + "]\n" + result.text);
      }
    }
    if (!output.length) {
      status.textContent = t("ocrBatchNoText");
      return;
    }
    const prompt = $("prompt");
    const existing = prompt.value.trim();
    const heading = state.lang === "ar" ? "النص المستخرج من الملفات:" : "Text extracted from files:";
    const room = Math.max(0, 20000 - existing.length - heading.length - 4);
    if (!room) throw new Error(state.lang === "ar" ? "المربع ممتلئ. اختصر السؤال ثم أعد استخراج النص." : "The prompt is full. Shorten it before extracting text.");
    const combined = output.join("\n\n");
    prompt.value = [existing, heading, combined.slice(0, room)].filter(Boolean).join("\n\n");
    prompt.focus();
    status.textContent = combined.length > room ? t("ocrBatchPartial") : t("ocrBatchReady");
  } catch (error) {
    status.textContent = error.message || t("ocrBatchTypeError");
  } finally {
    input.disabled = false;
    button.disabled = !input.files?.length;
  }
});

$("send-form").addEventListener("submit", async event => {
  event.preventDefault();
  if (state.busy) {
    state.controller?.abort();
    return;
  }
  if (!state.workspaceOnline || !$("model").value) {
    $("model-note").textContent = t("chatNeedsModel");
    $("model").focus();
    return;
  }
  const text = $("prompt").value.trim();
  const file = state.image;
  if (!text && !file) return;
  state.busy = true;
  state.controller = new AbortController();
  updateSendButton();
  let liveAssistant = null;
  try {
    if (!state.currentId) await startConversation();
    const retry = state.retryPending && state.lastRequest &&
      state.lastRequest.content === text && state.lastRequest.file === file &&
      state.lastRequest.conversationId === state.currentId;
    const clientMessageId = retry ? state.lastRequest.id : crypto.randomUUID();
    state.lastRequest = { id: clientMessageId, content: text, file, conversationId: state.currentId };
    state.retryPending = false;
    document.querySelectorAll(".message-error").forEach(node => node.remove());
    if (retry) {
      const previousAssistant = [...$("messages").querySelectorAll(".message.assistant")].reverse()
        .find(node => !node.classList.contains("message-error"));
      if (previousAssistant) previousAssistant.remove();
    } else {
      appendLiveMessage("user", text || (state.lang === "ar" ? "صف هذه الصورة." : "Describe this image."), file?.name);
    }
    liveAssistant = appendLiveMessage("assistant", "");
    const image = file ? {
      mimeType: file.type,
      name: file.name,
      data: await readImage(file, imageReadProgress())
    } : undefined;
    if (image) setImageProgress(t("imageSending"));
    const body = {
      content: text,
      mode: $("mode").value,
      model: $("model").value,
      clientMessageId,
      ...(image ? { image } : {})
    };
    await streamMessage(
      "/api/conversations/" + encodeURIComponent(state.currentId) + "/messages/stream",
      body,
      state.controller.signal,
      delta => {
        if (file && !liveAssistant.textContent) setImageProgress("");
        liveAssistant.textContent += delta;
      }
    );
    const latest = await api("/api/conversations/" + encodeURIComponent(state.currentId));
    state.currentUpdatedAt = latest.conversation.updatedAt;
    renderMessages(latest.conversation.messages);
    $("prompt").value = "";
    clearSelectedImage();
    state.lastRequest = null;
    state.retryPending = false;
    await loadConversations();
    $("prompt").focus();
  } catch (error) {
    if (file) setImageProgress("");
    state.retryPending = true;
    if (state.currentId) {
      const latest = await api("/api/conversations/" + encodeURIComponent(state.currentId)).catch(() => null);
      if (latest) {
        state.currentUpdatedAt = latest.conversation.updatedAt;
        if (error.name !== "AbortError" || !liveAssistant?.textContent) {
          renderMessages(latest.conversation.messages);
        }
      }
    }
    const errorNode = document.createElement("div");
    errorNode.className = "message assistant message-error";
    if (error.name === "AbortError") {
      errorNode.textContent = t("stopped");
    } else if (error.contextLimit) {
      const notice = document.createElement("div");
      notice.textContent = t("contextLimitNotice");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "quiet continue-conversation";
      button.textContent = t("continueInNewChat");
      errorNode.append(notice, button);
    } else {
      errorNode.textContent = (state.lang === "ar" ? "تعذّر إكمال الطلب: " : "Request failed: ") + error.message;
    }
    $("messages").append(errorNode);
  } finally {
    state.busy = false;
    state.controller = null;
    updateSendButton();
  }
});

function selectView(view) {
  view=workspaceView(view,state.user?.role==="owner");
  state.view = view;
  document.querySelectorAll(".module").forEach(button => {
    const active=button.dataset.view===view;
    button.classList.toggle("active",active);
    if(active)button.setAttribute("aria-current","page");else button.removeAttribute("aria-current");
  });
  WORKSPACE_VIEWS.forEach(name => {
    $("view-" + name).hidden = name !== view;
  });
  if (view === "home") refreshWorkspace();
  if (view === "library") loadLibrary().catch(error => alert(error.message));
  if (view === "studio") {
    ensureInitialMeshObject();
    syncMeshEditorControls();
    if (!state.mesh.photoMode) setGeneratedMode(state.mesh.objects.some(object => object.kind === "ai"));
    drawMesh();
  }
  if (view === "admin") loadAdminSettings().catch(error => setNotice("admin-notice", error.message, true));
}
document.querySelectorAll(".module").forEach(button => {
  button.addEventListener("click", () => selectView(button.dataset.view));
});
$("mode").addEventListener("change", () => {
  state.mode = $("mode").value;
  $("dba-review-tools").hidden = state.mode !== "dba";
});

$("sql-review-form").addEventListener("submit", event => {
  event.preventDefault();
  const result = reviewSql($("sql-review-query").value, $("sql-dialect").value);
  const lines = result.eligibleForExplain ? [
    t("sqlReviewEligible"), t("sqlReviewNoConnection"), t("sqlExplainTemplate") + ":", result.explainSql,
    t("sqlReviewWarnings") + ":", ...result.warnings.map(warning => "• " + warning)
  ] : [t("sqlReviewBlocked"), result.reason, t("sqlReviewNoConnection")];
  const output = $("sql-review-result");
  output.textContent = lines.join("\n");
  output.hidden = false;
});

$("plan-review-form").addEventListener("submit", event => {
  event.preventDefault();
  const result = reviewExecutionPlan($("plan-review-input").value, $("sql-dialect").value);
  const lines = result.ok
    ? [t("dbPlanTitle"), ...result.codes.map(code => t(code)), t(result.caveat)]
    : [t("dbDiagnosticRejected"), t("diagnostic_" + result.reason)];
  const output = $("plan-review-result");
  output.textContent = lines.join("\n\n");
  output.hidden = false;
});

$("db-error-form").addEventListener("submit", event => {
  event.preventDefault();
  const result = diagnoseDatabaseError($("db-error-input").value, $("sql-dialect").value);
  const lines = result.ok
    ? [t("dbErrorTitle"), t(result.code), t(result.followUp)]
    : [t("dbDiagnosticRejected"), t("diagnostic_" + result.reason)];
  const output = $("db-error-result");
  output.textContent = lines.join("\n\n");
  output.hidden = false;
});

function newMeshObjectId() {
  return globalThis.crypto?.randomUUID?.() || (Date.now().toString(36) + Math.random().toString(36).slice(2));
}

function selectedMeshObject() {
  return state.mesh.objects.find(object => object.id === state.mesh.selectedObjectId) || null;
}

function setPreviewZoom(value) {
  if (!Number.isFinite(Number(value))) return;
  const slider = $("preview-zoom");
  const minimum = Number(slider.min), maximum = Number(slider.max), step = Number(slider.step) || 1;
  const clamped = Math.max(minimum, Math.min(maximum, Number(value)));
  slider.value = String(Math.round(clamped / step) * step);
  $("preview-zoom-output").textContent = slider.value + "%";
  drawMesh();
}

function activeTouchDistance() {
  const points = [...meshPointers.values()].slice(0, 2);
  return points.length === 2 ? Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y) : 0;
}

function resetPreviewView() {
  state.mesh.rx = -0.25;
  state.mesh.ry = 0.52;
  $("rotation").value = "28";
  setPreviewZoom(100);
}

function meshCamera() {
  return {
    rx: state.mesh.ry,
    ry: 0,
    rz: state.mesh.rx + Number($("rotation").value) * Math.PI / 180,
    zoom: Number($("preview-zoom").value) / 100
  };
}

function cloneEditableScene(objects) {
  return objects.map(object => ({
    ...object,
    mesh: { vertices: object.mesh.vertices.map(vertex => vertex.slice(0, 3)), faces: object.mesh.faces },
    transform: {
      position: [...object.transform.position],
      rotation: [...object.transform.rotation],
      scale: [...object.transform.scale]
    }
  }));
}

function syncMeshHistoryButtons() {
  if (!$("undo-mesh-edit")) return;
  $("undo-mesh-edit").disabled = state.mesh.undoStack.length === 0;
  $("redo-mesh-edit").disabled = state.mesh.redoStack.length === 0;
}

function rememberMeshEdit() {
  state.mesh.undoStack.push({
    objects: cloneEditableScene(state.mesh.objects),
    selectedObjectId: state.mesh.selectedObjectId
  });
  const vertices = state.mesh.objects.reduce((sum, object) => sum + object.mesh.vertices.length, 0);
  const limit = vertices > 150000 ? 2 : vertices > 60000 ? 4 : 8;
  if (state.mesh.undoStack.length > limit) state.mesh.undoStack.splice(0, state.mesh.undoStack.length - limit);
  state.mesh.redoStack.length = 0;
  syncMeshHistoryButtons();
}

function restoreMeshEdit(snapshot) {
  state.mesh.objects = snapshot.objects;
  state.mesh.selectedObjectId = snapshot.selectedObjectId;
  if (!state.mesh.objects.some(object => object.id === state.mesh.selectedObjectId)) {
    state.mesh.selectedObjectId = state.mesh.objects.at(-1)?.id || "";
  }
  state.mesh.selectedVertexIndex = null;
  state.mesh.vertexDragContext = null;
  state.mesh.surfaceBrushContext = null;
  state.mesh.vertexDragging = false;
  state.mesh.surfaceDragging = false;
  state.mesh.surfaceSelecting = false;
  state.mesh.surfaceSelection = { objectId: "", triangles: [] };
  refreshEditorScene();
  syncMeshHistoryButtons();
}

function undoMeshEdit() {
  if (!state.mesh.undoStack.length) {
    setNotice("mesh-status", t("nothingToUndo"));
    return;
  }
  state.mesh.redoStack.push({ objects: cloneEditableScene(state.mesh.objects), selectedObjectId: state.mesh.selectedObjectId });
  restoreMeshEdit(state.mesh.undoStack.pop());
}

function redoMeshEdit() {
  if (!state.mesh.redoStack.length) {
    setNotice("mesh-status", t("nothingToRedo"));
    return;
  }
  state.mesh.undoStack.push({ objects: cloneEditableScene(state.mesh.objects), selectedObjectId: state.mesh.selectedObjectId });
  restoreMeshEdit(state.mesh.redoStack.pop());
}

function clearSurfaceSelection(redraw = true) {
  state.mesh.surfaceSelecting = false;
  state.mesh.surfaceSelection = { objectId: "", triangles: [] };
  syncSurfaceRegionControls();
  if (redraw) drawMesh();
}

function syncSurfaceRegionControls() {
  const selection = state.mesh.surfaceSelection;
  const count = selection?.objectId === state.mesh.selectedObjectId ? selection.triangles.length : 0;
  const active = state.mesh.vertexEditMode && $("mesh-sculpt-tool")?.value === "select-region";
  $("mesh-region-controls").hidden = !active;
  $("surface-selection-count").hidden = count === 0;
  $("surface-selection-count").textContent = count ? t("regionSelectionCount") + " " + count : "";
  $("clear-surface-selection").disabled = count === 0;
  $("delete-surface-selection").disabled = count === 0;
  $("extrude-surface-selection").disabled = count === 0;
  $("paint-surface-selection").disabled = count === 0;
}

function addSurfaceTriangleSelection(objectId, hit) {
  const selection = state.mesh.surfaceSelection;
  if (selection.objectId !== objectId) {
    selection.objectId = objectId;
    selection.triangles = [];
  }
  const exists = selection.triangles.some(item =>
    item.faceIndex === hit.faceIndex && item.triangleIndex === hit.triangleIndex);
  if (exists) return false;
  selection.triangles.push({ faceIndex: hit.faceIndex, triangleIndex: hit.triangleIndex });
  syncSurfaceRegionControls();
  drawMesh();
  return true;
}

function drawSurfaceSelectionOverlay(canvas) {
  const overlay = $("mesh-selection-overlay");
  const selection = state.mesh.surfaceSelection;
  overlay.replaceChildren();
  const visible = state.mesh.vertexEditMode && $("mesh-sculpt-tool").value === "select-region" &&
    selection.objectId === state.mesh.selectedObjectId && selection.triangles.length > 0;
  overlay.toggleAttribute("hidden", !visible);
  overlay.style.display = visible ? "block" : "none";
  if (!visible) return;
  overlay.style.visibility = "visible";
  overlay.style.opacity = "1";
  overlay.style.zIndex = "10";
  overlay.setAttribute("viewBox", "0 0 " + canvas.width + " " + canvas.height);
  overlay.setAttribute("preserveAspectRatio", "none");
  const wrapper = canvas.parentElement;
  const canvasRect = canvas.getBoundingClientRect();
  const wrapperRect = wrapper.getBoundingClientRect();
  overlay.style.inset = "auto";
  overlay.style.left = (canvasRect.left - wrapperRect.left - wrapper.clientLeft) + "px";
  overlay.style.top = (canvasRect.top - wrapperRect.top - wrapper.clientTop) + "px";
  overlay.style.width = canvasRect.width + "px";
  overlay.style.height = canvasRect.height + "px";
  try {
    const projected = projectMeshTriangles(
      state.mesh.objects, selection.objectId, meshCamera(), canvas.width, canvas.height, selection.triangles
    );
    for (const triangle of projected) {
      const polygon = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
      polygon.setAttribute("points", triangle.points.map(point => point.join(",")).join(" "));
      polygon.setAttribute("fill", "#ff875b");
      polygon.setAttribute("fill-opacity", "0.72");
      polygon.setAttribute("stroke", "#fff1c9");
      polygon.setAttribute("stroke-width", "3");
      polygon.setAttribute("vector-effect", "non-scaling-stroke");
      overlay.append(polygon);
    }
  } catch (error) {
    overlay.toggleAttribute("hidden", true);
    overlay.style.display = "none";
    setNotice("mesh-status", t("surfaceEditError") + " " + error.message, true);
  }
}

function syncSelectedVertexFields() {
  const object = selectedMeshObject();
  const vertex = object && Number.isSafeInteger(state.mesh.selectedVertexIndex) ?
    getMeshVertex(state.mesh.objects, object.id, state.mesh.selectedVertexIndex) : null;
  const tool = $("mesh-sculpt-tool")?.value || "raise";
  $("vertex-edit-controls").hidden = !state.mesh.vertexEditMode || tool !== "vertex";
  $("surface-edit-controls").hidden = !state.mesh.vertexEditMode;
  $("mesh-brush-controls").hidden = ["vertex", "delete-face", "select-region"].includes(tool);
  $("mesh-edit-warning").hidden = tool !== "delete-face" || !state.mesh.vertexEditMode;
  for (const [axis, id] of ["x", "y", "z"].map((axis, index) => [axis, "vertex-" + axis])) {
    $(id).disabled = !vertex;
    $(id).value = vertex ? String(vertex["xyz".indexOf(axis)]) : "";
  }
  $("mesh-edit-toggle").disabled = !object || state.mesh.photoMode;
  $("mesh-edit-toggle").textContent = state.mesh.vertexEditMode ? t("finishMeshEdit") : t("editMesh");
  $("move-object-toggle").disabled = !object || state.mesh.photoMode;
  $("move-object-toggle").textContent = state.mesh.objectMoveMode ? t("finishMoveObject") : t("moveObject");
  $("move-object-toggle").setAttribute("aria-pressed", String(state.mesh.objectMoveMode));
  const hint = tool === "vertex" ? "meshEditDragHint" : tool === "delete-face" ? "deleteFaceTool" :
    tool === "select-region" ? "selectRegionHint" : "surfaceEditReady";
  $("canvas-hint").textContent = t(state.mesh.objectMoveMode ? "moveObjectHint" : state.mesh.vertexEditMode ? hint : "dragHint");
  $("mesh-canvas").style.cursor = state.mesh.objectMoveMode ? "move" : state.mesh.vertexEditMode ? "crosshair" : "grab";
  $("mesh-detail-button").disabled = !object || state.mesh.photoMode;
  syncSurfaceRegionControls();
  syncMeshHistoryButtons();
}

function selectedCutNormal() {
  const normal = ["split-normal-x", "split-normal-y", "split-normal-z"].map(id => $(id).valueAsNumber);
  if (!normal.every(Number.isFinite) || normal.some(value => value < -1 || value > 1)) return null;
  const length = Math.hypot(...normal);
  return length >= 1e-8 ? normal.map(value => value / length) : null;
}

function suggestSafeCutOffset(object, normal) {
  if (!object || !normal || !object.mesh.vertices.length) return 0;
  const coordinates = object.mesh.vertices.map(vertex => vertex[0] * normal[0] + vertex[1] * normal[1] + vertex[2] * normal[2]).sort((a, b) => a - b);
  const unique = coordinates.filter((value, index) => index === 0 || Math.abs(value - coordinates[index - 1]) > 1e-8);
  const minimum = unique[0], maximum = unique.at(-1), center = (minimum + maximum) / 2;
  const intervals = [];
  for (let index = 0; index < unique.length - 1; index++) {
    const width = unique[index + 1] - unique[index];
    if (width > 1e-7) intervals.push({ width, center: (unique[index] + unique[index + 1]) / 2 });
  }
  intervals.sort((a, b) => b.width - a.width || Math.abs(a.center - center) - Math.abs(b.center - center));
  return Math.max(minimum + 1e-6, Math.min(maximum - 1e-6, intervals[0]?.center ?? center));
}

function syncSplitPrintControls(object = selectedMeshObject(), { resetOffset = false } = {}) {
  const normal = selectedCutNormal();
  const offsetField = $("split-offset");
  const rangeNote = $("split-cut-range");
  $("selected-part-print-note").textContent = t("selectedPartPrintNote");
  updateBuildVolumeFit(null);
  $("split-mesh-object").disabled = !object;
  $("repair-mesh-holes").disabled = !object;
  if (!object) {
    $("export-selected-stl").disabled = true;
    rangeNote.textContent = "";
    $("selected-part-print-report").textContent = t("noSelectedPartPrint");
    return;
  }
  if (!normal) {
    $("split-mesh-object").disabled = true;
    rangeNote.textContent = t("cutNormalInvalid");
  } else {
    const { minimum, maximum } = getMeshPlaneBounds(object.mesh, normal);
    $("split-mesh-object").disabled = maximum - minimum <= 1e-7;
    offsetField.min = String(minimum);
    offsetField.max = String(maximum);
    const currentOffset = offsetField.valueAsNumber;
    const tooCloseToVertex = object.mesh.vertices.some(vertex => Math.abs(vertex[0] * normal[0] + vertex[1] * normal[1] + vertex[2] * normal[2] - currentOffset) <= 1e-7);
    if (resetOffset || state.mesh.splitOffsetObjectId !== object.id || !Number.isFinite(currentOffset) ||
        currentOffset <= minimum || currentOffset >= maximum || tooCloseToVertex) {
      offsetField.value = String(Number(suggestSafeCutOffset(object, normal).toFixed(4)));
    }
    state.mesh.splitOffsetObjectId = object.id;
    rangeNote.textContent = t("cutRange").replace("{min}", minimum.toFixed(2)).replace("{max}", maximum.toFixed(2));
  }
  try {
    const report = inspectMeshForPrint(state.mesh.objects, object.id);
    $("repair-mesh-holes").disabled = report.valid;
    const template = t(report.valid ? "selectedPartPrintValid" : "selectedPartPrintInvalid");
    const values = {
      x: report.dimensionsMm[0].toFixed(2),
      y: report.dimensionsMm[1].toFixed(2),
      z: report.dimensionsMm[2].toFixed(2),
      triangles: report.triangles.toLocaleString(state.lang === "ar" ? "ar-EG" : "en-US"),
      volume: report.volumeMm3 === null ? "—" : report.volumeMm3.toLocaleString(state.lang === "ar" ? "ar-EG" : "en-US", { maximumFractionDigits: 2 })
    };
    $("selected-part-print-report").textContent = template.replace(/\{(x|y|z|triangles|volume)\}/g, (_, key) => values[key]);
    $("export-selected-stl").disabled = !report.valid;
    updateBuildVolumeFit(report);
  } catch {
    $("export-selected-stl").disabled = true;
    $("repair-mesh-holes").disabled = false;
    $("selected-part-print-report").textContent = t("selectedPartPrintUnavailable");
    updateBuildVolumeFit(null);
  }
}

function updateBuildVolumeFit(report) {
  const result = $("selected-part-fit-report");
  const orientationResult = $("selected-part-fit-orientations");
  const orientationControls = $("printer-fit-orientation-controls");
  const orientationSelect = $("printer-fit-orientation");
  const applyOrientation = $("apply-printer-fit-orientation");
  const placementControls = $("printer-fit-placement-controls");
  const placeOnBed = $("place-printer-fit-part");
  state.mesh.printSplitPreview = null;
  $("printer-split-controls").hidden = true;
  $("printer-split-summary").textContent = "";
  $("printer-split-parts").replaceChildren();
  $("apply-printer-split").hidden = true;
  const inputs = ["printer-bed-x", "printer-bed-y", "printer-bed-z"].map(id => $(id));
  const entered = inputs.map(input => input.value.trim());
  orientationResult.textContent = "";
  orientationControls.hidden = true;
  orientationSelect.replaceChildren();
  applyOrientation.disabled = true;
  placementControls.hidden = true;
  placeOnBed.disabled = true;
  if (!entered.some(Boolean)) {
    result.textContent = report ? t("printerFitEnter") : t("printerFitNoPart");
    return;
  }
  const bed = inputs.map(input => input.valueAsNumber);
  if (bed.some(value => !Number.isFinite(value) || value < 1 || value > 10000)) {
    result.textContent = t("printerFitInvalid");
    return;
  }
  if (!report) {
    result.textContent = t("printerFitNoPart");
    return;
  }
  if (!report.valid) {
    result.textContent = t("printerFitNeedsClosed");
    return;
  }
  try {
    const fit = checkBuildVolumeFit(report, bed);
    const orientationFit = suggestBuildVolumeOrientations(report, bed);
    const values = {
      x: fit.dimensionsMm[0].toFixed(2), y: fit.dimensionsMm[1].toFixed(2), z: fit.dimensionsMm[2].toFixed(2),
      bx: fit.bedDimensionsMm[0].toFixed(2), by: fit.bedDimensionsMm[1].toFixed(2), bz: fit.bedDimensionsMm[2].toFixed(2),
      axes: fit.oversizedAxes.join(", ")
    };
    const template = t(fit.fits ? "printerFitFits" : "printerFitTooLarge");
    result.textContent = template.replace(/\{(x|y|z|bx|by|bz|axes)\}/g, (_, key) => values[key]);
    if (fit.fits) {
      placementControls.hidden = false;
      placeOnBed.disabled = false;
    } else {
      $("printer-split-controls").hidden = false;
    }
    const alternatives = orientationFit.orientations.filter(orientation =>
      orientation.fits && orientation.sourceAxes.join("/") !== "X/Y/Z"
    );
    if (alternatives.length) {
      const options = alternatives.map(orientation =>
        `${orientation.sourceAxes.join("/")} (${orientation.dimensionsMm.map(value => value.toFixed(2)).join(" × ")} mm)`
      ).join("; ");
      orientationResult.textContent = t("printerFitAlternatives").replace("{options}", options);
      for (const orientation of alternatives) {
        const option = document.createElement("option");
        option.value = orientation.sourceAxes.join("/");
        option.textContent = `${option.value} (${orientation.dimensionsMm.map(value => value.toFixed(2)).join(" × ")} mm)`;
        orientationSelect.append(option);
      }
      orientationControls.hidden = false;
      applyOrientation.disabled = false;
    } else if (!fit.fits) {
      orientationResult.textContent = t("printerFitNoAlternative");
    }
  } catch {
    result.textContent = t("printerFitInvalid");
    orientationResult.textContent = "";
  }
}

for (const id of ["printer-bed-x", "printer-bed-y", "printer-bed-z"]) {
  $(id).addEventListener("input", () => syncSplitPrintControls());
}

$("preview-printer-split").addEventListener("click", () => {
  const object = selectedMeshObject();
  if (!object) return;
  const summary = $("printer-split-summary");
  const parts = $("printer-split-parts");
  const apply = $("apply-printer-split");
  const bed = ["printer-bed-x", "printer-bed-y", "printer-bed-z"].map(id => $(id).valueAsNumber);
  const scene = state.mesh.objects;
  state.mesh.printSplitPreview = null;
  parts.replaceChildren();
  apply.hidden = true;
  try {
    const plan = planBuildVolumeSplit(scene, object.id, bed, newMeshObjectId);
    if (plan.status !== "ready") {
      const message = {
        "open": "printerFitNeedsClosed",
        "fits": "printerFitAlreadyFits",
        "piece-limit": "printerSplitLimit",
        "manual-cut": "printerSplitManual"
      }[plan.status];
      summary.textContent = t(message);
      return;
    }
    const cutsByAxis = new Map();
    for (const { axis, cutPositionsMm } of plan.cuts) {
      if (!cutsByAxis.has(axis)) cutsByAxis.set(axis, new Set());
      for (const position of cutPositionsMm) cutsByAxis.get(axis).add(position.toFixed(2));
    }
    const cuts = [...cutsByAxis].map(([axis, positions]) =>
      axis + " " + [...positions].sort((first, second) => Number(first) - Number(second)).join(", ")
    ).join(" • ");
    summary.textContent = t("printerSplitPlan").replace("{count}", plan.partIds.length).replace("{cuts}", cuts);
    for (const report of plan.reports) {
      const item = document.createElement("li");
      item.textContent = report.dimensionsMm.map(size => size.toFixed(2)).join(" × ") + " mm";
      parts.append(item);
    }
    state.mesh.printSplitPreview = { scene, objectId: object.id, plan };
    apply.hidden = false;
  } catch {
    summary.textContent = t("printerSplitManual");
  }
});

$("apply-printer-split").addEventListener("click", () => {
  const preview = state.mesh.printSplitPreview;
  if (!preview || preview.scene !== state.mesh.objects || preview.objectId !== selectedMeshObject()?.id) return;
  applyEditableMeshSplit(preview.objectId, preview.plan);
  setNotice("mesh-status", t("printerSplitApplied").replace("{count}", preview.plan.partIds.length));
});

$("apply-printer-fit-orientation").addEventListener("click", () => {
  const object = selectedMeshObject();
  if (!object) return;
  try {
    const sourceAxes = $("printer-fit-orientation").value.split("/");
    const objects = applyMeshObjectAxisPermutation(state.mesh.objects, object.id, sourceAxes);
    rememberMeshEdit();
    state.mesh.objects = objects;
    refreshEditorScene();
    setNotice("mesh-status", t("printerFitApplied"));
  } catch (error) {
    setNotice("mesh-status", t("printerFitApplyError") + " " + error.message, true);
  }
});

$("place-printer-fit-part").addEventListener("click", () => {
  const object = selectedMeshObject();
  if (!object) return;
  try {
    const bed = ["printer-bed-x", "printer-bed-y", "printer-bed-z"].map(id => $(id).valueAsNumber);
    const origin = $("printer-bed-origin").value;
    const objects = placeMeshObjectOnBuildPlate(state.mesh.objects, object.id, bed, origin);
    if (objects === state.mesh.objects) {
      setNotice("mesh-status", t("printerFitAlreadyPlaced"));
      return;
    }
    rememberMeshEdit();
    state.mesh.objects = objects;
    refreshEditorScene();
    setNotice("mesh-status", t("printerFitPlaced"));
  } catch (error) {
    setNotice("mesh-status", t("printerFitPlaceError") + " " + error.message, true);
  }
});

function meshObjectColorHex(object) {
  const color = object?.material?.baseColorFactor || [0.3, 0.91, 0.83, 1];
  return "#" + color.slice(0, 3).map(value => Math.round(value * 255).toString(16).padStart(2, "0")).join("");
}

function meshBooleanErrorMessage(error) {
  const message = String(error?.message || "");
  if (/at most 10,000 triangles/i.test(message)) return t("booleanTriangleLimit");
  if (/repair both parts before a solid operation/i.test(message)) return t("booleanClosedRequired");
  if (/no overlapping printable volume/i.test(message)) return t("booleanNoOverlap");
  if (/safe .*limit|too many surface polygons|tree is too deep|exceeds the editor (triangle|vertex) limit/i.test(message)) {
    return t("booleanComplex");
  }
  return message;
}

function syncMeshBooleanControls() {
  const section = $("mesh-boolean-controls");
  if (!section) return;
  const targetSelect = $("mesh-boolean-target"), toolSelect = $("mesh-boolean-tool");
  const previousTarget = targetSelect.value;
  const previousTool = toolSelect.value;
  for (const select of [targetSelect, toolSelect]) {
    select.replaceChildren();
    for (const object of state.mesh.objects) {
      const option = document.createElement("option");
      option.value = object.id;
      option.textContent = object.name;
      select.append(option);
    }
  }
  const first = state.mesh.objects[0]?.id || "";
  const targetId = state.mesh.objects.some(object => object.id === previousTarget) ? previousTarget :
    (state.mesh.objects.some(object => object.id === state.mesh.selectedObjectId) ? state.mesh.selectedObjectId : first);
  const toolId = state.mesh.objects.some(object => object.id === previousTool && object.id !== targetId) ? previousTool :
    (state.mesh.objects.find(object => object.id !== targetId)?.id || "");
  targetSelect.value = targetId;
  toolSelect.value = toolId;
  section.hidden = state.mesh.objects.length < 2 || state.mesh.photoMode;
  $("mesh-boolean-apply").disabled = state.mesh.objects.length < 2 || !targetId || !toolId || targetId === toolId || state.mesh.photoMode;
}

function syncMeshEditorControls() {
  const select = $("mesh-object-select");
  if (!select) return;
  select.replaceChildren();
  for (const object of state.mesh.objects) {
    const option = document.createElement("option");
    option.value = object.id;
    option.textContent = object.name;
    select.append(option);
  }
  let object = selectedMeshObject();
  if (!object && state.mesh.objects.length) {
    object = state.mesh.objects[0];
    state.mesh.selectedObjectId = object.id;
  }
  select.value = object?.id || "";
  $("object-edit-controls").hidden = !object;
  $("scene-empty").hidden = Boolean(object);
  $("object-name").disabled = !object;
  $("object-name").value = object?.name || "";
  $("mesh-object-color").disabled = !object;
  $("mesh-object-color").value = meshObjectColorHex(object);
  $("mesh-uniform-color").hidden = !object?.material?.faceColors?.length;
  const fields = [
    ["position-x", "position", 0], ["position-y", "position", 1], ["position-z", "position", 2],
    ["object-rotation-x", "rotation", 0], ["object-rotation-y", "rotation", 1], ["object-rotation-z", "rotation", 2],
    ["scale-x", "scale", 0], ["scale-y", "scale", 1], ["scale-z", "scale", 2]
  ];
  for (const [id, group, axis] of fields) {
    $(id).disabled = !object;
    $(id).value = object ? String(object.transform[group][axis]) : (group === "scale" ? "1" : "0");
  }
  const boxDimensions = object?.primitiveShape === "Box" ? getBoxDimensions(object) : null;
  $("box-dimension-controls").hidden = !boxDimensions;
  for (const [id, axis] of [["box-width", 0], ["box-height", 1], ["box-depth", 2]]) {
    $(id).disabled = !boxDimensions;
    $(id).value = boxDimensions ? String(Number(boxDimensions[axis].toFixed(3))) : "20";
  }
  const sphereDimensions = object?.primitiveShape === "Sphere" ? getSphereDimensions(object) : null;
  $("sphere-dimension-controls").hidden = !sphereDimensions;
  for (const [id, axis] of [["sphere-diameter-x", 0], ["sphere-diameter-y", 1], ["sphere-diameter-z", 2]]) {
    $(id).disabled = !sphereDimensions;
    $(id).value = sphereDimensions ? String(Number(sphereDimensions[axis].toFixed(3))) : "20";
  }
  const cylinderDimensions = object?.primitiveShape === "Cylinder" ? getCylinderDimensions(object) : null;
  $("cylinder-dimension-controls").hidden = !cylinderDimensions;
  for (const [id, axis] of [["cylinder-diameter-x", 0], ["cylinder-height-y", 1], ["cylinder-diameter-z", 2]]) {
    $(id).disabled = !cylinderDimensions;
    $(id).value = cylinderDimensions ? String(Number(cylinderDimensions[axis].toFixed(3))) : "20";
  }
  $("add-shape").disabled = state.mesh.objects.length >= 64;
  $("duplicate-object").disabled = !object || state.mesh.objects.length >= 64;
  $("delete-object").disabled = !object;
  syncSplitPrintControls(object);
  syncMeshBooleanControls();
  syncSelectedVertexFields();
  $("export-obj").hidden = state.mesh.photoMode || state.mesh.objects.length === 0;
  $("export-3mf").hidden = state.mesh.photoMode || state.mesh.objects.length === 0;
  $("export-stl-zip").hidden = state.mesh.photoMode || state.mesh.objects.length === 0;
}

function ensureInitialMeshObject() {
  state.mesh.editorInitialized = true;
}

function refreshEditorScene(syncControls = true) {
  if (syncControls) syncMeshEditorControls();
  if (!state.mesh.photoMode) setGeneratedMode(state.mesh.objects.some(object => object.kind === "ai"));
  drawMesh();
}

function meshGeometry() {
  const camera = meshCamera();
  const objects = state.mesh.photoMesh ?
    [{ mesh: state.mesh.photoMesh, transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] } }] :
    state.mesh.objects;
  return combineMeshObjects(objects, camera);
}
function createMeshRenderer(canvas) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: true }) ||
    canvas.getContext("experimental-webgl", { alpha: false, antialias: true });
  if (!gl) return null;
  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const message = gl.getShaderInfoLog(shader) || "3D shader compilation failed.";
      gl.deleteShader(shader);
      throw new Error(message);
    }
    return shader;
  };
  const vertex = compile(gl.VERTEX_SHADER, [
    "attribute vec3 aPosition;",
    "attribute vec3 aNormal;",
    "attribute vec3 aColor;",
    "uniform float uAspect;",
    "varying float vLight;",
    "varying vec3 vColor;",
    "void main() {",
    "  gl_Position = vec4(aPosition.x * uAspect, aPosition.y, aPosition.z, 1.0);",
    "  vec3 lightDirection = normalize(vec3(-0.35, 0.62, 0.70));",
    "  float diffuse = abs(dot(normalize(aNormal), lightDirection));",
    "  vLight = 0.24 + 0.76 * diffuse;",
    "  vColor = aColor;",
    "}",
  ].join("\n"));
  const fragment = compile(gl.FRAGMENT_SHADER, [
    "precision mediump float;",
    "varying float vLight;",
    "varying vec3 vColor;",
    "void main() {",
    "  vec3 shadow = vColor * 0.20;",
    "  gl_FragColor = vec4(mix(shadow, vColor, vLight), 1.0);",
    "}",
  ].join("\n"));
  const program = gl.createProgram();
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.bindAttribLocation(program, 0, "aPosition");
  gl.bindAttribLocation(program, 1, "aNormal");
  gl.bindAttribLocation(program, 2, "aColor");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) || "3D shader linking failed.");
  }
  const buffer = gl.createBuffer();
  if (!buffer) throw new Error("Could not allocate a 3D preview buffer.");
  const colorBuffer = gl.createBuffer();
  if (!colorBuffer) throw new Error("Could not allocate a 3D material buffer.");
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.disable(gl.CULL_FACE);
  gl.clearColor(0.035, 0.067, 0.105, 1);
  return { gl, program, buffer, colorBuffer, aspect: gl.getUniformLocation(program, "uAspect") };
}

function drawMeshCanvasFallback(canvas, data, colors, vertexCount) {
  const context = canvas.getContext("2d");
  if (!context) return false;
  const width = canvas.width, height = canvas.height;
  context.clearRect(0, 0, width, height);
  context.fillStyle = "#09121c";
  context.fillRect(0, 0, width, height);
  const triangleCount = vertexCount / 3;
  const depth = new Float32Array(triangleCount);
  const order = new Uint32Array(triangleCount);
  for (let triangle = 0; triangle < triangleCount; triangle++) {
    const offset = triangle * 18;
    depth[triangle] = (data[offset + 2] + data[offset + 8] + data[offset + 14]) / 3;
    order[triangle] = triangle;
  }
  order.sort((a, b) => depth[b] - depth[a]);
  for (const triangle of order) {
    const offset = triangle * 18;
    const normalX = data[offset + 3], normalY = data[offset + 4], normalZ = data[offset + 5];
    const light = Math.abs(normalX * -0.35 + normalY * 0.62 + normalZ * 0.70);
    const colorOffset = triangle * 9;
    const shade = 0.2 + 0.8 * light;
    const red = Math.round(Math.min(1, colors[colorOffset]) * shade * 255);
    const green = Math.round(Math.min(1, colors[colorOffset + 1]) * shade * 255);
    const blue = Math.round(Math.min(1, colors[colorOffset + 2]) * shade * 255);
    context.fillStyle = "rgb(" + red + " " + green + " " + blue + ")";
    context.beginPath();
    for (let corner = 0; corner < 3; corner++) {
      const x = (data[offset + corner * 6] * 0.5 + 0.5) * width;
      const y = (0.5 - data[offset + corner * 6 + 1] * 0.5) * height;
      if (corner === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.closePath();
    context.fill();
  }
  return true;
}

function drawSelectedVertexMarker(canvas, packed) {
  const marker = $("mesh-vertex-marker");
  const object = selectedMeshObject();
  if (!state.mesh.vertexEditMode || $("mesh-sculpt-tool").value !== "vertex" || !object || !Number.isSafeInteger(state.mesh.selectedVertexIndex)) {
    marker.hidden = true;
    return;
  }
  const vertex = getMeshVertexInView(state.mesh.objects, object.id, state.mesh.selectedVertexIndex, meshCamera());
  if (!vertex) {
    marker.hidden = true;
    return;
  }
  const aspect = canvas.height / canvas.width;
  const x = ((vertex[0] - packed.center[0]) * packed.scale * aspect * 0.5 + 0.5) * canvas.width;
  const y = (0.5 - (vertex[1] - packed.center[1]) * packed.scale * 0.5) * canvas.height;
  const canvasRect = canvas.getBoundingClientRect();
  const wrapRect = canvas.parentElement.getBoundingClientRect();
  marker.style.left = (canvasRect.left - wrapRect.left + x / canvas.width * canvasRect.width) + "px";
  marker.style.top = (canvasRect.top - wrapRect.top + y / canvas.height * canvasRect.height) + "px";
  marker.hidden = false;
}

function drawMeshBrushMarker(canvas, packed) {
  const marker = $("mesh-brush-marker");
  const tool = $("mesh-sculpt-tool").value;
  if (!state.mesh.vertexEditMode || !["raise", "lower", "smooth"].includes(tool) || !state.mesh.brushCursor) {
    marker.hidden = true;
    return;
  }
  const canvasRect = canvas.getBoundingClientRect();
  const wrapRect = canvas.parentElement.getBoundingClientRect();
  const diameter = Number($("mesh-brush-size").value) * packed.scale * canvasRect.height;
  marker.style.width = diameter + "px";
  marker.style.height = diameter + "px";
  marker.style.left = (state.mesh.brushCursor.x - wrapRect.left) + "px";
  marker.style.top = (state.mesh.brushCursor.y - wrapRect.top) + "px";
  marker.hidden = false;
}

function moveMeshBrushMarker(event) {
  const marker = $("mesh-brush-marker");
  if (!state.mesh.vertexEditMode || !["raise", "lower", "smooth"].includes($("mesh-sculpt-tool").value)) {
    marker.hidden = true;
    return;
  }
  const wrapRect = $("mesh-canvas").parentElement.getBoundingClientRect();
  state.mesh.brushCursor = { x: event.clientX, y: event.clientY };
  marker.style.left = (event.clientX - wrapRect.left) + "px";
  marker.style.top = (event.clientY - wrapRect.top) + "px";
  marker.hidden = false;
}

function renderMesh() {
  const canvas = $("mesh-canvas");
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  if (!rect.width) return;
  const ratio = window.devicePixelRatio || 1;
  const targetWidth = Math.max(1, Math.round(rect.width * ratio));
  const targetHeight = Math.max(1, Math.round(rect.height * ratio));
  if (canvas.width !== targetWidth) canvas.width = targetWidth;
  if (canvas.height !== targetHeight) canvas.height = targetHeight;
  const mesh = meshGeometry();
  if (!mesh.vertices.length || !mesh.faces.length) {
    $("mesh-vertex-marker").hidden = true;
    $("mesh-brush-marker").hidden = true;
    if (meshRenderer && meshRenderer.gl) {
      meshRenderer.gl.viewport(0, 0, canvas.width, canvas.height);
      meshRenderer.gl.clear(meshRenderer.gl.COLOR_BUFFER_BIT | meshRenderer.gl.DEPTH_BUFFER_BIT);
    } else {
      const context = canvas.getContext("2d");
      if (context) {
        context.fillStyle = "#09121c";
        context.fillRect(0, 0, canvas.width, canvas.height);
      }
    }
    return;
  }
  let packed;
  try {
    packed = packMeshTriangles(mesh, canvas.height / canvas.width, meshCamera().zoom);
  } catch (error) {
    setNotice("mesh-status", t("meshRendererUnavailable") + " " + error.message, true);
    return;
  }
  drawSelectedVertexMarker(canvas, packed);
  drawMeshBrushMarker(canvas, packed);
  if (meshRenderer === undefined) {
    try {
      meshRenderer = createMeshRenderer(canvas) || false;
    } catch {
      meshRenderer = false;
    }
  }
  if (meshRenderer) {
    const { gl, program, buffer, colorBuffer, aspect } = meshRenderer;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, packed.data, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, packed.colors, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 12, 0);
    gl.uniform1f(aspect, canvas.height / canvas.width);
    gl.drawArrays(gl.TRIANGLES, 0, packed.vertexCount);
    return;
  }
  if (!drawMeshCanvasFallback(canvas, packed.data, packed.colors, packed.vertexCount)) {
    setNotice("mesh-status", t("meshRendererUnavailable"), true);
  }
}

function drawMesh() {
  if (meshRenderScheduled) return;
  meshRenderScheduled = true;
  requestAnimationFrame(() => {
    meshRenderScheduled = false;
    renderMesh();
    drawSurfaceSelectionOverlay($("mesh-canvas"));
  });
}

$("rotation").addEventListener("input", drawMesh);
$("preview-zoom").addEventListener("input", () => {
  $("preview-zoom-output").textContent = $("preview-zoom").value + "%";
  drawMesh();
});
$("repair-mesh-holes").addEventListener("click", () => {
  const object = selectedMeshObject();
  if (!object) return;
  try {
    const repaired = repairMeshHoles(state.mesh.objects, object.id);
    rememberMeshEdit();
    state.mesh.objects = repaired;
    clearSurfaceSelection(false);
    refreshEditorScene();
    setNotice("mesh-status", t("repairHolesSuccess"));
  } catch (error) {
    const message = String(error?.message || "");
    const key = /no open boundaries/i.test(message) ? "repairHolesNoOpen" :
      /Only flat hole boundaries/i.test(message) ? "repairHolesNonPlanar" : "repairHolesUnsafe";
    setNotice("mesh-status", t("repairHolesError") + " " + t(key), true);
  }
});
$("reset-preview-view").addEventListener("click", resetPreviewView);
$("mesh-object-select").addEventListener("change", () => {
  clearSurfaceSelection(false);
  state.mesh.selectedObjectId = $("mesh-object-select").value;
  state.mesh.selectedVertexIndex = null;
  state.mesh.vertexDragContext = null;
  state.mesh.surfaceBrushContext = null;
  refreshEditorScene();
});
$("mesh-boolean-target").addEventListener("change", syncMeshBooleanControls);
$("mesh-boolean-tool").addEventListener("change", syncMeshBooleanControls);
$("mesh-boolean-apply").addEventListener("click", () => {
  const targetId = $("mesh-boolean-target").value;
  const toolId = $("mesh-boolean-tool").value;
  const target = state.mesh.objects.find(object => object.id === targetId);
  if (!target || !toolId || targetId === toolId) return;
  try {
    const objects = applyMeshBoolean(state.mesh.objects, targetId, toolId, $("mesh-boolean-operation").value, {
      resultName: target.name
    });
    const result = objects.find(object => object.id === targetId);
    if (!result) throw new TypeError("The solid operation did not return its editable result.");
    rememberMeshEdit();
    state.mesh.objects = objects;
    state.mesh.selectedObjectId = targetId;
    state.mesh.vertexEditMode = false;
    state.mesh.objectMoveMode = false;
    state.mesh.objectDragging = false;
    state.mesh.objectDragContext = null;
    state.mesh.selectedVertexIndex = null;
    if (state.mesh.generatedObjectId === targetId || state.mesh.generatedObjectId === toolId) {
      state.mesh.generatedObjectId = targetId;
    }
    clearSurfaceSelection(false);
    refreshEditorScene();
    setNotice("mesh-status", t("booleanSuccess"));
  } catch (error) {
    setNotice("mesh-status", t("booleanError") + " " + meshBooleanErrorMessage(error), true);
  }
});
$("split-axis").addEventListener("change", () => {
  const axisIndex = { x: 0, y: 1, z: 2 }[$("split-axis").value];
  if (axisIndex !== undefined) {
    ["split-normal-x", "split-normal-y", "split-normal-z"].forEach((id, index) => { $(id).value = index === axisIndex ? "1" : "0"; });
  }
  syncSplitPrintControls(selectedMeshObject(), { resetOffset: true });
});
for (const id of ["split-normal-x", "split-normal-y", "split-normal-z"]) {
  $(id).addEventListener("change", () => {
    $("split-axis").value = "custom";
    syncSplitPrintControls(selectedMeshObject(), { resetOffset: true });
  });
}
$("mesh-edit-toggle").addEventListener("click", () => {
  state.mesh.vertexEditMode = !state.mesh.vertexEditMode;
  state.mesh.objectMoveMode = false;
  state.mesh.vertexDragging = false;
  state.mesh.objectDragging = false;
  state.mesh.objectDragContext = null;
  state.mesh.surfaceDragging = false;
  state.mesh.vertexDragContext = null;
  state.mesh.surfaceBrushContext = null;
  state.mesh.brushCursor = null;
  state.mesh.selectedVertexIndex = null;
  clearSurfaceSelection(false);
  syncSelectedVertexFields();
  drawMesh();
});
$("move-object-toggle").addEventListener("click", () => {
  state.mesh.objectMoveMode = !state.mesh.objectMoveMode;
  state.mesh.vertexEditMode = false;
  state.mesh.vertexDragging = false;
  state.mesh.vertexDragContext = null;
  state.mesh.surfaceDragging = false;
  state.mesh.surfaceSelecting = false;
  state.mesh.surfaceBrushContext = null;
  state.mesh.objectDragging = false;
  state.mesh.objectDragChanged = false;
  state.mesh.objectDragContext = null;
  state.mesh.selectedVertexIndex = null;
  state.mesh.brushCursor = null;
  clearSurfaceSelection(false);
  syncSelectedVertexFields();
  setNotice("mesh-status", t(state.mesh.objectMoveMode ? "moveObjectHint" : "dragHint"));
  drawMesh();
});
$("mesh-sculpt-tool").addEventListener("change", () => {
  state.mesh.selectedVertexIndex = null;
  state.mesh.brushCursor = null;
  syncSelectedVertexFields();
  drawMesh();
});
$("clear-surface-selection").addEventListener("click", () => clearSurfaceSelection());
$("paint-surface-selection").addEventListener("click", () => {
  const object = selectedMeshObject();
  const selection = state.mesh.surfaceSelection;
  if (!object || selection?.objectId !== object.id || !selection.triangles.length) return;
  const faceIndexes = [...new Set(selection.triangles.map(item => item.faceIndex))];
  try {
    rememberMeshEdit();
    state.mesh.objects = setMeshFaceColors(state.mesh.objects, object.id, faceIndexes, $("mesh-surface-color").value);
    clearSurfaceSelection(false);
    refreshEditorScene();
    setNotice("mesh-status", t("surfacePainted"));
  } catch (error) {
    setNotice("mesh-status", t("surfaceEditError") + " " + error.message, true);
  }
});
$("delete-surface-selection").addEventListener("click", () => {
  const selection = state.mesh.surfaceSelection;
  if (!selection.triangles.length || selection.objectId !== state.mesh.selectedObjectId) return;
  const count = selection.triangles.length;
  try {
    rememberMeshEdit();
    state.mesh.objects = deleteMeshTriangles(state.mesh.objects, selection.objectId, selection.triangles);
    clearSurfaceSelection(false);
    refreshEditorScene();
    setNotice("mesh-status", t("regionDeleted") + " (" + count + ")");
  } catch (error) {
    setNotice("mesh-status", t("surfaceEditError") + " " + error.message, true);
  }
});
$("extrude-surface-selection").addEventListener("click", () => {
  const selection = state.mesh.surfaceSelection;
  if (!selection.triangles.length || selection.objectId !== state.mesh.selectedObjectId) return;
  try {
    const extruded = extrudeMeshTriangles(
      state.mesh.objects, selection.objectId, selection.triangles, Number($("mesh-extrusion-height").value)
    );
    rememberMeshEdit();
    state.mesh.objects = extruded;
    clearSurfaceSelection(false);
    refreshEditorScene();
    const isClosed = validateClosedMesh(combineMeshObjects(extruded)).valid;
    setNotice("mesh-status", t(isClosed ? "regionExtruded" : "regionExtrudedOpen"), !isClosed);
  } catch (error) {
    setNotice("mesh-status", t("regionExtrudeError") + " " + error.message, true);
  }
});
$("mesh-detail-button").addEventListener("click", () => {
  const object = selectedMeshObject();
  if (!object) return;
  try {
    const detailed = subdivideMeshObject(state.mesh.objects, object.id, 1);
    rememberMeshEdit();
    state.mesh.objects = detailed;
    state.mesh.selectedVertexIndex = null;
    clearSurfaceSelection(false);
    refreshEditorScene();
    setNotice("mesh-status", t("meshDetailAdded"));
  } catch (error) {
    setNotice("mesh-status", t("surfaceEditError") + " " + error.message, true);
  }
});
$("undo-mesh-edit").addEventListener("click", undoMeshEdit);
$("redo-mesh-edit").addEventListener("click", redoMeshEdit);
$("save-mesh-project").addEventListener("click", () => {
  try {
    const project = serializeMeshProject({
      objects: state.mesh.objects,
      selectedObjectId: state.mesh.selectedObjectId,
      undoStack: state.mesh.undoStack,
      redoStack: state.mesh.redoStack
    });
    const blob = new Blob([project.content], { type: "application/json;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "abshdy-3d-project.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1500);
    setNotice("mesh-status", t(project.historyTruncated ? "projectSavedHistoryTrimmed" : "projectSaved"));
  } catch (error) {
    setNotice("mesh-status", t("projectSaveError") + " " + error.message, true);
  }
});
$("load-mesh-project").addEventListener("click", () => $("mesh-project-file").click());
$("mesh-project-file").addEventListener("change", async () => {
  const file = $("mesh-project-file").files?.[0];
  if (!file) return;
  try {
    if (file.size > MAX_MESH_PROJECT_BYTES) throw new TypeError("Project file is larger than the 64 MiB limit.");
    const project = deserializeMeshProject(await file.text());
    if (!window.confirm(t("projectLoadConfirm"))) return;

    if (state.mesh.photoUrl) URL.revokeObjectURL(state.mesh.photoUrl);
    state.mesh.photoUrl = "";
    state.mesh.photoPixels = null;
    state.mesh.photoMesh = null;
    state.mesh.photoName = "";
    state.mesh.photoSourceName = "";
    state.mesh.generatedMesh = null;
    state.mesh.generatedObjectId = "";
    state.mesh.generatedObj = "";
    state.mesh.generatedCompute = "";
    state.mesh.generatedInferenceDurationMs = null;
    state.mesh.objects = project.objects;
    state.mesh.selectedObjectId = project.selectedObjectId;
    state.mesh.undoStack = project.undoStack;
    state.mesh.redoStack = project.redoStack;
    state.mesh.selectedVertexIndex = null;
    state.mesh.surfaceSelection = { objectId: "", triangles: [] };
    state.mesh.objectMoveMode = false;
    state.mesh.objectDragging = false;
    state.mesh.objectDragChanged = false;
    state.mesh.objectDragContext = null;
    state.mesh.vertexEditMode = false;
    state.mesh.vertexDragging = false;
    state.mesh.vertexDragContext = null;
    state.mesh.surfaceDragging = false;
    state.mesh.surfaceSelecting = false;
    state.mesh.surfaceBrushContext = null;
    state.mesh.brushCursor = null;
    state.mesh.splitOffsetObjectId = "";
    state.mesh.editorInitialized = true;
    $("mesh-reference").hidden = true;
    $("mesh-reference").removeAttribute("src");
    $("mesh-reference").alt = "";
    $("mesh-image").value = "";
    setPhotoMode(false);
    refreshEditorScene();
    setGeneratedMode(state.mesh.objects.some(object => object.kind === "ai"));
    syncMeshHistoryButtons();
    setNotice("mesh-status", t(project.historyTruncated ? "projectLoadedHistoryTrimmed" : "projectLoaded"));
  } catch (error) {
    setNotice("mesh-status", t("projectLoadError") + " " + error.message, true);
  } finally {
    $("mesh-project-file").value = "";
  }
});
function updateMeshBrushOutputs() {
  $("mesh-brush-size-output").textContent = $("mesh-brush-size").value + (state.lang === "ar" ? " مم" : " mm");
  $("mesh-brush-strength-output").textContent = $("mesh-brush-strength").value;
}
$("mesh-brush-size").addEventListener("input", () => { updateMeshBrushOutputs(); drawMesh(); });
$("mesh-brush-strength").addEventListener("input", updateMeshBrushOutputs);
updateMeshBrushOutputs();
for (const [id, axis] of [["vertex-x", 0], ["vertex-y", 1], ["vertex-z", 2]]) {
  $(id).addEventListener("change", () => {
    const object = selectedMeshObject();
    const value = $(id).valueAsNumber;
    if (!object || !Number.isSafeInteger(state.mesh.selectedVertexIndex) || !Number.isFinite(value)) return;
    try {
      const vertex = getMeshVertex(state.mesh.objects, object.id, state.mesh.selectedVertexIndex);
      vertex[axis] = value;
      rememberMeshEdit();
      state.mesh.objects = setMeshVertex(state.mesh.objects, object.id, state.mesh.selectedVertexIndex, vertex);
      syncSelectedVertexFields();
      drawMesh();
      setNotice("mesh-status", t("vertexEditReady"));
    } catch (error) {
      syncSelectedVertexFields();
      setNotice("mesh-status", t("vertexEditError") + " " + error.message, true);
    }
  });
}
$("object-name").addEventListener("change", () => {
  const object = selectedMeshObject();
  if (!object) return;
  rememberMeshEdit();
  object.name = $("object-name").value.replace(/[\r\n\u0000-\u001f]/g, " ").trim().slice(0, 60) || "Object";
  refreshEditorScene();
});
$("mesh-object-color").addEventListener("change", () => {
  const object = selectedMeshObject();
  if (!object) return;
  const color = $("mesh-object-color").value;
  if (meshObjectColorHex(object) === color.toLowerCase()) return;
  try {
    rememberMeshEdit();
    state.mesh.objects = setMeshObjectColor(state.mesh.objects, object.id, color);
    refreshEditorScene();
    setNotice("mesh-status", t("colorUpdated"));
  } catch (error) {
    $("mesh-object-color").value = meshObjectColorHex(object);
    setNotice("mesh-status", t("colorError") + " " + error.message, true);
  }
});
$("mesh-uniform-color").addEventListener("click", () => {
  const object = selectedMeshObject();
  if (!object?.material?.faceColors?.length) return;
  const color = $("mesh-object-color").value;
  try {
    const recolored = setMeshObjectColor(state.mesh.objects, object.id, color, { uniform: true });
    rememberMeshEdit();
    state.mesh.objects = recolored;
    refreshEditorScene();
    setNotice("mesh-status", t("uniformPartColorApplied"));
  } catch (error) {
    setNotice("mesh-status", t("colorError") + " " + error.message, true);
  }
});
const objectTransformFields = [
  ["position-x", "position", 0], ["position-y", "position", 1], ["position-z", "position", 2],
  ["object-rotation-x", "rotation", 0], ["object-rotation-y", "rotation", 1], ["object-rotation-z", "rotation", 2],
  ["scale-x", "scale", 0], ["scale-y", "scale", 1], ["scale-z", "scale", 2]
];
for (const [id, group, axis] of objectTransformFields) {
  $(id).addEventListener("input", () => {
    const object = selectedMeshObject();
    const field = $(id);
    const value = field.valueAsNumber;
    const limit = group === "position" ? 1000 : group === "rotation" ? 3600 : 100;
    if (!object || !Number.isFinite(value) || (group === "scale" ? value <= 0 || value > limit : Math.abs(value) > limit)) {
      setNotice("mesh-status", t("transformLimit"), true);
      return;
    }
    if (!state.mesh.transformEditTracked) {
      rememberMeshEdit();
      state.mesh.transformEditTracked = true;
    }
    object.transform[group][axis] = value;
    refreshEditorScene(false);
  });
  $(id).addEventListener("change", () => { state.mesh.transformEditTracked = false; });
}
function bindPrimitiveDimensionFields(shape, fields, getDimensions, setDimensions, updatedKey, errorKey) {
  for (const [id] of fields) {
    $(id).addEventListener("change", () => {
    const object = selectedMeshObject();
    if (!object || object.primitiveShape !== shape) return;
    const dimensions = fields.map(([fieldId]) => $(fieldId).valueAsNumber);
    try {
      const current = getDimensions(object);
      const unchanged = current.every((value, index) => Math.abs(value - dimensions[index]) < 1e-9);
      if (unchanged) return;
      const updated = setDimensions(state.mesh.objects, object.id, dimensions);
      rememberMeshEdit();
      state.mesh.objects = updated;
      refreshEditorScene();
      setNotice("mesh-status", t(updatedKey));
    } catch (error) {
      syncMeshEditorControls();
      setNotice("mesh-status", t(errorKey) + " " + error.message, true);
    }
  });
}
}
bindPrimitiveDimensionFields("Box", [["box-width", 0], ["box-height", 1], ["box-depth", 2]],
  getBoxDimensions, setBoxDimensions, "boxResized", "boxDimensionError");
bindPrimitiveDimensionFields("Sphere", [["sphere-diameter-x", 0], ["sphere-diameter-y", 1], ["sphere-diameter-z", 2]],
  getSphereDimensions, setSphereDimensions, "sphereResized", "sphereDimensionError");
bindPrimitiveDimensionFields("Cylinder", [["cylinder-diameter-x", 0], ["cylinder-height-y", 1], ["cylinder-diameter-z", 2]],
  getCylinderDimensions, setCylinderDimensions, "cylinderResized", "cylinderDimensionError");
$("add-shape").addEventListener("click", () => {
  try {
    const count = state.mesh.objects.length;
    const shape = $("shape").value;
    const object = createMeshObject(createPrimitiveMesh(shape), {
      id: newMeshObjectId(), name: (state.lang === "ar" ? "جزء " : "Part ") + (count + 1), kind: "primitive", primitiveShape: shape
    });
    object.transform.position = [(count % 8) * 25, Math.floor(count / 8) * 25, 0];
    rememberMeshEdit();
    state.mesh.objects = appendMeshObject(state.mesh.objects, object);
    state.mesh.editorInitialized = true;
    state.mesh.selectedObjectId = object.id;
    state.mesh.selectedVertexIndex = null;
    refreshEditorScene();
    setNotice("mesh-status", t("partAdded"));
  } catch (error) {
    setNotice("mesh-status", error.message, true);
  }
});
$("duplicate-object").addEventListener("click", () => {
  try {
    const id = newMeshObjectId();
    rememberMeshEdit();
    state.mesh.objects = duplicateMeshObject(state.mesh.objects, state.mesh.selectedObjectId, id);
    state.mesh.selectedObjectId = id;
    state.mesh.selectedVertexIndex = null;
    refreshEditorScene();
    setNotice("mesh-status", t("partDuplicated"));
  } catch (error) {
    setNotice("mesh-status", error.message, true);
  }
});
$("delete-object").addEventListener("click", () => {
  try {
    const deletedId = state.mesh.selectedObjectId;
    rememberMeshEdit();
    state.mesh.objects = removeMeshObject(state.mesh.objects, deletedId);
    if (state.mesh.generatedObjectId === deletedId) {
      state.mesh.generatedObjectId = "";
      state.mesh.generatedMesh = null;
      state.mesh.generatedObj = "";
    }
    state.mesh.selectedObjectId = state.mesh.objects.at(-1)?.id || "";
    state.mesh.selectedVertexIndex = null;
    refreshEditorScene();
    setNotice("mesh-status", t("partDeleted"));
  } catch (error) {
    setNotice("mesh-status", error.message, true);
  }
});
$("mesh-import-files").addEventListener("change", async () => {
  const files = Array.from($("mesh-import-files").files || []);
  if (!files.length) return;
  try {
    if (files.reduce((sum, file) => sum + file.size, 0) > 24 * 1024 * 1024) throw new TypeError("The selected model files must total 24 MiB or less.");
    const grouped = files.map(file => ({ file, extension: file.name.split(".").at(-1)?.toLowerCase() || "" }));
    const glb = grouped.filter(item => item.extension === "glb");
    let parts;
    let modelName;
    if (glb.length === 1 && grouped.length === 1) {
      const file = glb[0].file;
      parts = parseGlbScene(await file.arrayBuffer()).objects;
      modelName = file.name.replace(/\.[^.]+$/, "").slice(0, 40) || "Imported GLB";
    } else {
      const obj = grouped.filter(item => item.extension === "obj");
      const mtl = grouped.filter(item => item.extension === "mtl");
      if (glb.length || obj.length !== 1 || mtl.length > 1 || grouped.length !== obj.length + mtl.length) throw new TypeError("Choose one GLB, or one OBJ with at most one matching MTL file.");
      const objFile = obj[0].file;
      const mtlText = mtl.length ? await mtl[0].file.text() : "";
      parts = parseObjScene(await objFile.text(), mtlText);
      modelName = objFile.name.replace(/\.[^.]+$/, "").slice(0, 40) || "Imported OBJ";
    }
    if (!parts.length || parts.length > 64) throw new TypeError("The model must contain between one and 64 editable parts.");
    let nextObjects = state.mesh.objects;
    let lastId = "";
    for (const part of parts) {
      const id = newMeshObjectId();
      const partName = part.name && part.name !== "Imported OBJ" ? modelName + " · " + part.name : modelName;
      const object = createMeshObject(part.mesh, { id, name: partName, kind: "imported", material: part.material || null });
      nextObjects = appendMeshObject(nextObjects, object);
      lastId = id;
    }
    rememberMeshEdit();
    state.mesh.objects = nextObjects;
    state.mesh.editorInitialized = true;
    state.mesh.selectedObjectId = lastId;
    state.mesh.selectedVertexIndex = null;
    state.mesh.photoMesh = null;
    setPhotoMode(false);
    refreshEditorScene();
    setNotice("mesh-status", t("modelImported") + " " + parts.length);
  } catch (error) {
    setNotice("mesh-status", t("objImportError") + " " + error.message, true);
  } finally {
    $("mesh-import-files").value = "";
  }
});
["photo-width", "photo-height", "photo-relief", "photo-base", "photo-contrast", "photo-invert"].forEach(id => {
  $(id).addEventListener("input", refreshPhotoRelief);
});
$("mesh-canvas").addEventListener("pointerdown", event => {
  const canvas = $("mesh-canvas");
  if (state.mesh.vertexEditMode) {
    const object = selectedMeshObject();
    if (!object) return;
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const tool = $("mesh-sculpt-tool").value;
    try {
      if (tool === "vertex") {
        const picked = pickMeshVertex(state.mesh.objects, object.id, meshCamera(), rect.width, rect.height, x, y, 22);
        if (!picked) {
          setNotice("mesh-status", t("selectVertex"), true);
          return;
        }
        rememberMeshEdit();
        state.mesh.selectedVertexIndex = picked.index;
        state.mesh.vertexDragContext = createMeshVertexDragContext(state.mesh.objects, object.id, picked.index, meshCamera());
        state.mesh.vertexDragging = true;
        state.mesh.dragging = false;
        syncSelectedVertexFields();
        setNotice("mesh-status", t("vertexEditReady"));
      } else if (tool === "select-region") {
        const hit = pickMeshSurface(state.mesh.objects, object.id, meshCamera(), rect.width, rect.height, x, y);
        if (!hit) {
          setNotice("mesh-status", t("surfaceEditError") + " " + t("selectVertex"), true);
          return;
        }
        addSurfaceTriangleSelection(object.id, hit);
        state.mesh.surfaceSelecting = true;
        state.mesh.dragging = false;
        setNotice("mesh-status", t("selectRegionHint"));
      } else if (tool === "delete-face") {
        const hit = pickMeshSurface(state.mesh.objects, object.id, meshCamera(), rect.width, rect.height, x, y);
        if (!hit) {
          setNotice("mesh-status", t("surfaceEditError") + " " + t("selectVertex"), true);
          return;
        }
        rememberMeshEdit();
        state.mesh.objects = deleteMeshFace(state.mesh.objects, object.id, hit.faceIndex, hit.triangleIndex);
        clearSurfaceSelection(false);
        refreshEditorScene();
        setNotice("mesh-status", t("faceDeleted"), true);
        return;
      } else {
        state.mesh.surfaceBrushContext = createMeshBrushContext(
          state.mesh.objects, object.id, meshCamera(), rect.width, rect.height, x, y,
          Number($("mesh-brush-size").value), tool
        );
        rememberMeshEdit();
        state.mesh.surfaceDragging = true;
        state.mesh.dragging = false;
        state.mesh.brushCursor = { x: event.clientX, y: event.clientY };
        setNotice("mesh-status", t("surfaceEditReady"));
      }
    } catch (error) {
      const message = /too few vertices|too few points/i.test(error.message) ? t("brushNeedsDetail") : error.message;
      setNotice("mesh-status", t("surfaceEditError") + " " + message, true);
      return;
    }
    canvas.setPointerCapture(event.pointerId);
    return;
  }
  if (state.mesh.objectMoveMode) {
    if (state.mesh.objectDragging) return;
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    try {
      const hit = pickMeshObject(state.mesh.objects, meshCamera(), rect.width, rect.height, x, y);
      if (!hit) return;
      const changedSelection = state.mesh.selectedObjectId !== hit.objectId;
      state.mesh.selectedObjectId = hit.objectId;
      state.mesh.selectedVertexIndex = null;
      state.mesh.vertexDragContext = null;
      clearSurfaceSelection(false);
      state.mesh.objectDragContext = createMeshObjectDragContext(
        state.mesh.objects, hit.objectId, meshCamera(), rect.width, rect.height, x, y
      );
      state.mesh.objectDragging = true;
      state.mesh.objectDragChanged = false;
      if (changedSelection) syncMeshEditorControls();
      canvas.setPointerCapture(event.pointerId);
      if (changedSelection) setNotice("mesh-status", t("objectSelected") + (selectedMeshObject()?.name || ""));
    } catch (error) {
      setNotice("mesh-status", t("moveObjectError") + " " + error.message, true);
    }
    return;
  }
  if (event.pointerType === "touch") {
    meshPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    canvas.setPointerCapture(event.pointerId);
    if (meshPointers.size === 1) {
      state.mesh.dragging = true;
      state.mesh.lastX = event.clientX;
      state.mesh.lastY = event.clientY;
    } else {
      state.mesh.dragging = false;
      meshPinchDistance = activeTouchDistance();
    }
    return;
  }
  state.mesh.dragging = true;
  state.mesh.lastX = event.clientX;
  state.mesh.lastY = event.clientY;
  canvas.setPointerCapture(event.pointerId);
});
$("mesh-canvas").addEventListener("pointermove", event => {
  if (state.mesh.objectDragging && state.mesh.objectDragContext) {
    const canvas = $("mesh-canvas");
    const rect = canvas.getBoundingClientRect();
    const start = state.mesh.objectDragContext;
    if ((event.clientX - rect.left - start.startX) ** 2 + (event.clientY - rect.top - start.startY) ** 2 < 4) return;
    try {
      const updated = moveMeshObjectInView(state.mesh.objects, start,
        event.clientX - rect.left, event.clientY - rect.top, rect.width, rect.height);
      const before = selectedMeshObject()?.transform.position;
      const after = updated.find(object => object.id === start.objectId)?.transform.position;
      if (!after || before?.every((value, axis) => Math.abs(value - after[axis]) < 1e-9)) return;
      if (!state.mesh.objectDragChanged) rememberMeshEdit();
      state.mesh.objects = updated;
      state.mesh.objectDragChanged = true;
      drawMesh();
    } catch (error) {
      setNotice("mesh-status", t("moveObjectError") + " " + error.message, true);
    }
    return;
  }
  if (state.mesh.surfaceSelecting) {
    const canvas = $("mesh-canvas");
    const object = selectedMeshObject();
    if (!object) return;
    const rect = canvas.getBoundingClientRect();
    const hit = pickMeshSurface(state.mesh.objects, object.id, meshCamera(), rect.width, rect.height,
      event.clientX - rect.left, event.clientY - rect.top);
    if (hit) addSurfaceTriangleSelection(object.id, hit);
    return;
  }
  if (state.mesh.vertexDragging && state.mesh.vertexDragContext) {
    const canvas = $("mesh-canvas");
    const rect = canvas.getBoundingClientRect();
    try {
      state.mesh.objects = moveMeshVertexInView(
        state.mesh.objects, state.mesh.vertexDragContext,
        event.clientX - rect.left, event.clientY - rect.top, rect.width, rect.height
      );
      syncSelectedVertexFields();
      drawMesh();
    } catch (error) {
      setNotice("mesh-status", t("vertexEditError") + " " + error.message, true);
    }
    return;
  }
  if (state.mesh.surfaceDragging && state.mesh.surfaceBrushContext) {
    const canvas = $("mesh-canvas");
    try {
      state.mesh.objects = applyMeshBrush(
        state.mesh.objects, state.mesh.surfaceBrushContext,
        event.clientY - canvas.getBoundingClientRect().top,
        Number($("mesh-brush-strength").value)
      );
      drawMesh();
    } catch (error) {
      setNotice("mesh-status", t("surfaceEditError") + " " + error.message, true);
    }
    return;
  }
  if (state.mesh.vertexEditMode) {
    moveMeshBrushMarker(event);
    return;
  }
  if (event.pointerType === "touch" && meshPointers.has(event.pointerId)) {
    const point = { x: event.clientX, y: event.clientY };
    meshPointers.set(event.pointerId, point);
    if (meshPointers.size > 1) {
      const distance = activeTouchDistance();
      if (meshPinchDistance > 0 && distance > 0) {
        setPreviewZoom(Number($("preview-zoom").value) * distance / meshPinchDistance);
      }
      meshPinchDistance = distance;
    } else {
      state.mesh.ry += (point.x - state.mesh.lastX) * .009;
      state.mesh.rx += (point.y - state.mesh.lastY) * .009;
      state.mesh.lastX = point.x;
      state.mesh.lastY = point.y;
      drawMesh();
    }
    return;
  }
  if (!state.mesh.dragging) return;
  state.mesh.ry += (event.clientX - state.mesh.lastX) * .009;
  state.mesh.rx += (event.clientY - state.mesh.lastY) * .009;
  state.mesh.lastX = event.clientX;
  state.mesh.lastY = event.clientY;
  drawMesh();
});
function finishMeshPointer(event) {
  const objectMoved = state.mesh.objectDragging && state.mesh.objectDragChanged;
  state.mesh.objectDragging = false;
  state.mesh.objectDragChanged = false;
  state.mesh.objectDragContext = null;
  const wasTouch = meshPointers.delete(event.pointerId);
  const resumeSingleTouch = wasTouch && meshPointers.size === 1;
  state.mesh.dragging = false;
  state.mesh.vertexDragging = false;
  state.mesh.surfaceDragging = false;
  state.mesh.surfaceSelecting = false;
  state.mesh.vertexDragContext = null;
  state.mesh.surfaceBrushContext = null;
  meshPinchDistance = 0;
  if (resumeSingleTouch) {
    const remaining = [...meshPointers.values()][0];
    state.mesh.dragging = true;
    state.mesh.lastX = remaining.x;
    state.mesh.lastY = remaining.y;
  }
  if (objectMoved) {
    refreshEditorScene();
    setNotice("mesh-status", t("objectMoved"));
  }
}
$("mesh-canvas").addEventListener("pointerup", finishMeshPointer);
$("mesh-canvas").addEventListener("pointercancel", finishMeshPointer);
$("mesh-canvas").addEventListener("keydown", event => {
  const key = event.key;
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "+", "=", "-", "_", "Home"].includes(key)) event.preventDefault();
  if (key === "ArrowLeft") state.mesh.ry += 0.12;
  else if (key === "ArrowRight") state.mesh.ry -= 0.12;
  else if (key === "ArrowUp") state.mesh.rx -= 0.12;
  else if (key === "ArrowDown") state.mesh.rx += 0.12;
  else if (key === "+" || key === "=") { setPreviewZoom(Number($("preview-zoom").value) + 10); return; }
  else if (key === "-" || key === "_") { setPreviewZoom(Number($("preview-zoom").value) - 10); return; }
  else if (key === "Home") { resetPreviewView(); return; }
  else return;
  drawMesh();
});
$("mesh-canvas").addEventListener("wheel", event => {
  event.preventDefault();
  setPreviewZoom(Number($("preview-zoom").value) * Math.exp(-event.deltaY * 0.001));
}, { passive: false });
$("mesh-canvas").addEventListener("pointerleave", () => {
  if (!state.mesh.surfaceDragging) {
    state.mesh.brushCursor = null;
    $("mesh-brush-marker").hidden = true;
  }
});
window.addEventListener("resize", drawMesh);

$("export-obj").addEventListener("click", () => {
  if (!state.mesh.objects.length) return;
  try {
    const packageFiles = exportObjMtlPackage(state.mesh.objects);
    const download = (fileName, contents) => {
      const blob = new Blob([contents], { type: "text/plain;charset=utf-8" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = fileName;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1500);
    };
    download(packageFiles.materialLibraryName, packageFiles.mtl);
    download("abshdy-scene.obj", packageFiles.obj);
    setNotice("mesh-status", t("objPackageReady"));
  } catch (error) {
    setNotice("mesh-status", t("objExportError") + " " + error.message, true);
  }
});
$("export-3mf").addEventListener("click", () => {
  if (!state.mesh.objects.length) return;
  try {
    const bytes = exportThreeMfPackage(state.mesh.objects);
    const blob = new Blob([bytes], { type: "model/3mf" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "abshdy-scene.3mf";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1500);
    setNotice("mesh-status", t("threeMfReady"));
  } catch (error) {
    const isOpenMesh = /closed|non-manifold|orientation|degenerate/i.test(error.message);
    setNotice("mesh-status", isOpenMesh ? t("threeMfNeedsRepair") : t("threeMfError") + " " + error.message, true);
  }
});
$("export-stl-zip").addEventListener("click", () => {
  if (!state.mesh.objects.length) return;
  try {
    const bytes = exportStlBundle(state.mesh.objects);
    const blob = new Blob([bytes], { type: "application/zip" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "abshdy-printable-parts-stl.zip";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1500);
    setNotice("mesh-status", t("stlBundleReady"));
  } catch (error) {
    const isOpenMesh = /closed|non-manifold|orientation|degenerate/i.test(error.message);
    setNotice("mesh-status", isOpenMesh ? t("stlBundleNeedsRepair") : t("stlBundleError") + " " + error.message, true);
  }
});
function syncPhotoActions() {
  const hasPhoto = Boolean(state.mesh.photoPixels);
  $("photo-controls").hidden = !state.mesh.photoMode;
  $("build-photo-relief").hidden = !hasPhoto || state.mesh.photoMode;
  $("generate-3d").hidden = !hasPhoto || !state.mesh.triposrReady;
  $("generate-3d").disabled = !state.mesh.triposrReady || state.mesh.generating;
  $("refresh-triposr").hidden = !hasPhoto;
  $("triposr-guide").hidden = !hasPhoto;
  $("triposr-note").hidden = !hasPhoto;
  $("clear-photo").hidden = !hasPhoto;
  renderTripoSRNote();
}

function renderTripoSRNote() {
  const note = $("triposr-note");
  if (!note) return;
  const mesh = state.mesh;
  if (!mesh.photoPixels) {
    note.hidden = true;
    return;
  }
  note.hidden = false;
  if (mesh.triposrChecking) {
    note.textContent = t("checkingTripoSR");
  } else if (mesh.generating) {
    note.textContent = t("reconstructing3d");
  } else if (mesh.triposrUnavailable) {
    note.textContent = t("triposrUnavailable");
  } else if (mesh.triposrReady) {
    note.textContent = t("triposrReady");
    const runtime = mesh.triposrRuntime;
    if (runtime && runtime.cudaAvailable && Number.isFinite(runtime.gpuMemoryGb) && runtime.gpuMemoryGb < 6) {
      note.textContent += " " + t("triposrLowVram");
    } else if (runtime && !runtime.cudaAvailable) {
      note.textContent += " " + t("triposrCpuOnly");
    }
  } else {
    const detail = mesh.triposrMissing.join(", ") ||
      (state.lang === "ar" ? "إعداد TripoSR" : "TripoSR setup");
    note.textContent = t("triposrMissing") + detail;
  }
  const hardware = state.hardware;
  const runtime = mesh.triposrRuntime;
  if (!runtime) {
    if (hardware?.imageToMeshProfile === "below-reference") {
      note.textContent += " " + t("triposrHostVramLow").replace("{gb}", hardware.vramGb);
    } else if (hardware?.imageToMeshProfile === "reference-or-higher") {
      note.textContent += " " + t("triposrHostVramReference").replace("{gb}", hardware.vramGb);
    } else if (hardware?.imageToMeshProfile === "unknown") {
      note.textContent += " " + t("triposrHostVramUnknown");
    }
  }
  if (hardware?.imageToMeshRamConstrained && (!runtime || !runtime.cudaAvailable)) {
    note.textContent += " " + t("triposrHostRamLow");
  }
}

function setPhotoMode(enabled) {
  state.mesh.photoMode = enabled;
  if (enabled) {
    state.mesh.objectMoveMode = false;
    state.mesh.objectDragging = false;
    state.mesh.objectDragChanged = false;
    state.mesh.objectDragContext = null;
    state.mesh.vertexEditMode = false;
    state.mesh.selectedVertexIndex = null;
    state.mesh.vertexDragging = false;
    state.mesh.vertexDragContext = null;
    state.mesh.surfaceDragging = false;
    state.mesh.surfaceBrushContext = null;
    state.mesh.brushCursor = null;
  }
  $("primitive-controls").hidden = enabled;
  $("shape-control").hidden = false;
  $("export-obj").hidden = enabled || state.mesh.objects.length === 0;
  $("export-3mf").hidden = enabled || state.mesh.objects.length === 0;
  $("export-stl-zip").hidden = enabled || state.mesh.objects.length === 0;
  $("export-stl").hidden = !enabled;
  $("photo-note").textContent = t("meshLimit");
  syncPhotoActions();
  syncMeshEditorControls();
  syncSelectedVertexFields();
  if (enabled) setNotice("mesh-status", t("photoReady"));
}
function setGeneratedMode(enabled) {
  $("primitive-controls").hidden = false;
  $("shape-control").hidden = false;
  $("export-obj").hidden = state.mesh.objects.length === 0;
  $("export-3mf").hidden = state.mesh.objects.length === 0;
  $("export-stl-zip").hidden = state.mesh.objects.length === 0;
  $("photo-note").textContent = enabled ? t("generatedMeshReady") :
    state.mesh.objects.length ? t("sceneReady") : t("meshLimit");
  let check = null;
  try {
    if (state.mesh.objects.length) check = validateClosedMesh(combineMeshObjects(state.mesh.objects));
  } catch {}
  const printable = Boolean(check?.valid);
  $("export-stl").hidden = !printable;
  $("export-stl").disabled = !printable;
  syncPhotoActions();
  if (enabled && !printable) setNotice("mesh-status", t("stlMeshNeedsRepair"), true);
}
function refreshPhotoRelief() {
  if (!state.mesh.photoPixels) return;
  state.mesh.photoMesh = buildPhotoRelief(state.mesh.photoPixels, {
    widthMm: Number($("photo-width").value),
    heightMm: Number($("photo-height").value),
    reliefMm: Number($("photo-relief").value),
    baseMm: Number($("photo-base").value),
    contrast: Number($("photo-contrast").value),
    invert: $("photo-invert").checked,
    samples: 56
  });
  for (const [inputId, outputId, labelKey] of [
    ["photo-width", "photo-width-output", "photoWidthValue"],
    ["photo-height", "photo-height-output", "photoHeightValue"],
    ["photo-relief", "photo-relief-output", "photoReliefValue"],
    ["photo-base", "photo-base-output", "photoBaseValue"]
  ]) {
    $(outputId).textContent = t(labelKey) + ": " + $(inputId).value + " mm";
  }
  $("photo-contrast-output").textContent = t("photoContrast") + ": " + $("photo-contrast").value;
  drawMesh();
}

async function refreshTripoSRStatus({ file = null, autoGenerate = false } = {}) {
  $("refresh-triposr").disabled = true;
  state.mesh.triposrChecking = true;
  state.mesh.triposrUnavailable = false;
  renderTripoSRNote();
  setNotice("mesh-status", t("checkingTripoSR"));
  try {
    const status = await api("/api/mesh/status");
    state.mesh.triposrReady = Boolean(status.ready);
    state.mesh.triposrMissing = Array.isArray(status.missing) ? status.missing : [];
    state.mesh.triposrRuntime = status.runtime && typeof status.runtime === "object" ? status.runtime : null;
    state.mesh.triposrUnavailable = false;
    syncPhotoActions();
    if (!state.mesh.triposrReady) {
      const detail = state.mesh.triposrMissing.join(", ") || (state.lang === "ar" ? "إعداد TripoSR" : "TripoSR setup");
      setNotice("mesh-status", t("triposrMissing") + detail, true);
      return status;
    }
    if (autoGenerate && file && $("mesh-image").files[0] === file) {
      await reconstructPhotoImage(file);
    } else {
      setNotice("mesh-status", t("triposrReady"));
    }
    return status;
  } catch (error) {
    state.mesh.triposrReady = false;
    state.mesh.triposrMissing = [];
    state.mesh.triposrRuntime = null;
    state.mesh.triposrUnavailable = true;
    syncPhotoActions();
    setNotice("mesh-status", t("triposrUnavailable") + " " + error.message, true);
    return null;
  } finally {
    state.mesh.triposrChecking = false;
    $("refresh-triposr").disabled = false;
    renderTripoSRNote();
  }
}

async function reconstructPhotoImage(file) {
  if (!file || !state.mesh.photoPixels || !state.mesh.triposrReady || state.mesh.generating) return false;
  state.mesh.generating = true;
  syncPhotoActions();
  $("generate-3d").textContent = t("reconstructing3d");
  setNotice("mesh-status", t("reconstructing3d"));
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    let binary = "";
    for (let offset = 0; offset < bytes.length; offset += 0x8000) {
      binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
    }
    const response = await fetch("/api/mesh/reconstruct", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mimeType: file.type, data: btoa(binary) })
    });
    if (!response.ok) {
      let message = "HTTP " + response.status;
      try { message = (await response.json()).error || message; } catch {}
      throw new Error(message);
    }
    const obj = await response.text();
    if ($("mesh-image").files[0] !== file) return false;
    const mesh = parseObjMesh(obj);
    const generatedId = newMeshObjectId();
    const generatedName = file.name.replace(/\.[^.]+$/, "").replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "AI model";
    const generatedObject = createMeshObject(mesh, {
      id: generatedId, name: generatedName, kind: "ai",
      material: mesh.faceColors ? { faceColors: mesh.faceColors } : null
    });
    state.mesh.objects = appendMeshObject(state.mesh.objects, generatedObject);
    state.mesh.selectedObjectId = generatedId;
    state.mesh.selectedVertexIndex = null;
    state.mesh.editorInitialized = true;
    state.mesh.generatedObjectId = generatedId;
    state.mesh.generatedMesh = mesh;
    state.mesh.generatedObj = obj;
    state.mesh.generatedCompute = response.headers.get("x-abshdy-compute") || "unknown";
    const inferenceDurationHeader = response.headers.get("x-abshdy-3d-inference-ms");
    const inferenceDurationValue = inferenceDurationHeader && /^\d{1,8}$/.test(inferenceDurationHeader) ? Number(inferenceDurationHeader) : NaN;
    state.mesh.generatedInferenceDurationMs = Number.isSafeInteger(inferenceDurationValue) && inferenceDurationValue <= 3600000 ? inferenceDurationValue : null;
    state.mesh.photoMesh = null;
    setPhotoMode(false);
    syncMeshEditorControls();
    setGeneratedMode(true);
    drawMesh();
    const inferenceMessage = state.mesh.generatedInferenceDurationMs === null ? "" : " " +
      t("triposrInferenceDuration").replace("{seconds}", (state.mesh.generatedInferenceDurationMs / 1000).toLocaleString(state.lang === "ar" ? "ar-EG" : "en-US", { maximumFractionDigits: 1 }));
    const computeMessage = state.mesh.generatedCompute === "cpu" ? t("cpuProcessing") :
      state.mesh.generatedCompute === "cpu-fallback" ? t("cpuFallback") :
      state.mesh.generatedCompute.startsWith("cuda-low-memory-") ?
        t("gpuProcessing") + " " + (state.lang === "ar" ? "(حجم القطعة " : "(chunk size ") +
        state.mesh.generatedCompute.split("-").at(-1) + ")" : "";
    const generatedPrintCheck = validateClosedMesh(combineMeshObjects([generatedObject]));
    setNotice("mesh-status", t(generatedPrintCheck.valid ? "generatedMeshReady" : "generatedMeshNeedsRepair") + " " + computeMessage + inferenceMessage, !generatedPrintCheck.valid);
    return true;
  } catch (error) {
    setNotice("mesh-status", t("generatedMeshError") + " " + error.message, true);
    return false;
  } finally {
    state.mesh.generating = false;
    $("generate-3d").textContent = t("reconstruct3d");
    syncPhotoActions();
    renderTripoSRNote();
  }
}

$("mesh-image").addEventListener("change", async () => {
  const file = $("mesh-image").files[0];
  if (!file) return;
  state.mesh.photoPixels = null;
  state.mesh.photoMesh = null;
  state.mesh.generatedCompute = "";
    state.mesh.generatedInferenceDurationMs = null;
  state.mesh.photoName = "";
  if (state.mesh.photoUrl) URL.revokeObjectURL(state.mesh.photoUrl);
  state.mesh.photoUrl = "";
  state.mesh.photoSourceName = "";
  $("mesh-reference").hidden = true;
  $("mesh-reference").removeAttribute("src");
  $("mesh-reference").alt = "";
  setPhotoMode(false);
  setGeneratedMode(false);
  drawMesh();
  setNotice("mesh-status", t("photoLoading"));
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 20 * 1024 * 1024) {
    setNotice("mesh-status", t("photoBadType"), true);
    alert(t("photoBadType"));
    $("mesh-image").value = "";
    return;
  }
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
    if (bitmap.width * bitmap.height > 12_000_000) throw new RangeError(t("photoTooLarge"));
    const longest = 56;
    const columns = Math.max(2, Math.round(longest * Math.min(1, bitmap.width / bitmap.height)));
    const rows = Math.max(2, Math.round(longest * Math.min(1, bitmap.height / bitmap.width)));
    const downsample = document.createElement("canvas");
    downsample.width = columns;
    downsample.height = rows;
    const context = downsample.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error(t("photoDecodeError"));
    context.drawImage(bitmap, 0, 0, columns, rows);
    state.mesh.photoPixels = { width: columns, height: rows, data: context.getImageData(0, 0, columns, rows).data };
    state.mesh.generatedCompute = "";
    state.mesh.generatedInferenceDurationMs = null;
    if (state.mesh.photoUrl) URL.revokeObjectURL(state.mesh.photoUrl);
    state.mesh.photoUrl = URL.createObjectURL(file);
    state.mesh.photoSourceName = file.name;
    $("mesh-reference").src = state.mesh.photoUrl;
    $("mesh-reference").alt = t("meshReferenceAlt") + ": " + file.name;
    $("mesh-reference").hidden = false;
    state.mesh.photoName = file.name.replace(/\.[^.]+$/, "").replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "photo-relief";
    const widthMm = 100;
    $("photo-width").value = String(widthMm);
    $("photo-height").value = String(Math.max(30, Math.min(200, Math.round(widthMm * bitmap.height / bitmap.width))));
    state.mesh.rx = -0.35;
    state.mesh.ry = 0.46;
    setPhotoMode(false);
    setGeneratedMode(false);
    await refreshTripoSRStatus({ file, autoGenerate: true });
  } catch (error) {
    state.mesh.photoPixels = null;
    state.mesh.photoMesh = null;
    state.mesh.generatedCompute = "";
    state.mesh.generatedInferenceDurationMs = null;
    if (state.mesh.photoUrl) URL.revokeObjectURL(state.mesh.photoUrl);
    state.mesh.photoUrl = "";
    state.mesh.photoSourceName = "";
    $("mesh-reference").hidden = true;
    $("mesh-reference").removeAttribute("src");
    $("mesh-reference").alt = "";
    setPhotoMode(false);
    setGeneratedMode(state.mesh.objects.some(object => object.kind === "ai"));
    setNotice("mesh-status", error instanceof RangeError ? error.message : t("photoDecodeError"), true);
    alert(error instanceof RangeError ? error.message : t("photoDecodeError"));
  } finally {
    if (bitmap) bitmap.close();
  }
});
$("generate-3d").addEventListener("click", () => reconstructPhotoImage($("mesh-image").files[0]));
$("refresh-triposr").addEventListener("click", () => refreshTripoSRStatus({
  file: $("mesh-image").files[0], autoGenerate: Boolean(state.mesh.photoPixels)
}));
$("build-photo-relief").addEventListener("click", () => {
  if (!state.mesh.photoPixels) return;
  setPhotoMode(true);
  refreshPhotoRelief();
});
function applyEditableMeshSplit(sourceId, split) {
  rememberMeshEdit();
  state.mesh.objects = split.objects;
  state.mesh.selectedObjectId = split.partIds.at(-1);
  state.mesh.selectedVertexIndex = null;
  state.mesh.objectMoveMode = false;
  state.mesh.objectDragging = false;
  state.mesh.objectDragContext = null;
  if (state.mesh.generatedObjectId === sourceId) state.mesh.generatedObjectId = split.partIds.at(-1);
  clearSurfaceSelection(false);
  refreshEditorScene();
}

$("split-mesh-object").addEventListener("click", () => {
  const source = selectedMeshObject();
  if (!source) return;
  try {
    const split = splitMeshObjectIntoEqualParts(state.mesh.objects, source.id, {
      axis: $("split-axis").value,
      normal: selectedCutNormal(),
      firstOffset: $("split-offset").valueAsNumber,
      parts: $("split-part-count").valueAsNumber,
      gap: $("split-gap").valueAsNumber,
      createId: newMeshObjectId
    });
    applyEditableMeshSplit(source.id, split);
    setNotice("mesh-status", t("splitSuccess").replace("{count}", String(split.partIds.length)));
  } catch (error) {
    setNotice("mesh-status", t("splitError") + " " + error.message, true);
  }
});
$("export-selected-stl").addEventListener("click", () => {
  const object = selectedMeshObject();
  if (!object) return;
  try {
    const mesh = combineMeshObjects([object]);
    const check = validateClosedMesh(mesh);
    if (!check.valid) throw new TypeError(check.errors.join(" "));
    const bytes = exportBinaryStl(mesh);
    const blob = new Blob([bytes], { type: "model/stl" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    const baseName = object.name.replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "abshdy-part";
    link.download = baseName + ".stl";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1500);
    setNotice("mesh-status", t("selectedStlReady"));
  } catch (error) {
    setNotice("mesh-status", t("selectedStlNeedsRepair") + " " + error.message, true);
  }
});
$("export-stl").addEventListener("click", () => {
  try {
    const mesh = state.mesh.photoMode ? state.mesh.photoMesh :
      (state.mesh.objects.length ? combineMeshObjects(state.mesh.objects) : null);
    if (!mesh) throw new TypeError(t("stlError"));
    const check = validateClosedMesh(mesh);
    if (!check.valid) throw new TypeError(check.errors.join(" "));
    const bytes = exportBinaryStl(mesh);
    const blob = new Blob([bytes], { type: "model/stl" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    const baseName = state.mesh.photoMode ? (state.mesh.photoName || "photo-relief") : "abshdy-scene";
    link.download = baseName + ".stl";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1500);
    setNotice("mesh-status", t("stlReady"));
  } catch (error) {
    setNotice("mesh-status", t("stlError") + " " + error.message, true);
  }
});
$("clear-photo").addEventListener("click", () => {
  state.mesh.photoPixels = null;
  state.mesh.photoMesh = null;
  state.mesh.generatedCompute = "";
    state.mesh.generatedInferenceDurationMs = null;
  state.mesh.photoName = "";
  state.mesh.photoSourceName = "";
  if (state.mesh.photoUrl) URL.revokeObjectURL(state.mesh.photoUrl);
  state.mesh.photoUrl = "";
  $("generate-3d").hidden = true;
  $("triposr-note").hidden = true;
  $("mesh-reference").hidden = true;
  $("mesh-reference").removeAttribute("src");
  $("mesh-reference").alt = "";
  $("mesh-image").value = "";
  setPhotoMode(false);
  setGeneratedMode(state.mesh.objects.some(object => object.kind === "ai"));
  drawMesh();
});

$("run-code").addEventListener("click", async () => {
  const language = $("run-language").value;
  const source = $("run-source").value;
  if (!window.confirm(t("sandboxConfirm"))) return;
  $("run-code").disabled = true;
  $("run-result").textContent = t("sandboxRunning");
  try {
    const result = await api("/api/execute", {
      method: "POST",
      body: JSON.stringify({ language, source })
    });
    $("run-result").textContent = [
      t("sandboxResultSource"),
      t("sandboxExitCode") + ": " + String(result.exitCode),
      ...(result.timedOut ? [t("sandboxTimedOut")] : []),
      t("sandboxStdout") + ":\n" + (result.stdout || t("sandboxNoOutput")),
      t("sandboxStderr") + ":\n" + (result.stderr || t("sandboxNoOutput"))
    ].join("\n");
  } catch (error) {
    $("run-result").textContent = error.message;
  } finally {
    $("run-code").disabled = false;
  }
});

async function loadAdminSettings() {
  const settings = await api("/api/admin/settings");
  $("app-name").value = settings.appName || "ABSHDY";
  $("accent").value = settings.accent || "#72d9d1";
  $("sandbox-state").textContent = settings.sandboxEnabled ?
    (state.lang === "ar" ? "التنفيذ المعزول مفعّل." : "Sandbox execution is enabled.") :
    (state.lang === "ar" ? "التنفيذ المعزول متوقف افتراضيًا." : "Sandbox execution is disabled by default.");
  await Promise.all([loadMembers(), loadDevices(), loadJobs(), loadAuditEvents(), loadDatabaseProfiles()]);
}

async function loadDatabaseProfiles() {
  const data = await api("/api/admin/database-profiles");
  const list = $("database-profile-list");
  list.replaceChildren();
  const profileSelect = $("database-run-profile");
  profileSelect.replaceChildren();
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = t("databaseRunChooseProfile");
  profileSelect.append(placeholder);
  for (const profile of data.profiles) {
    const option = document.createElement("option");
    option.value = profile.id;
    option.textContent = `${profile.name} · ${profile.engine} · ${profile.database}`;
    profileSelect.append(option);
    const row = document.createElement("div");
    row.className = "account-row";
    const label = document.createElement("span");
    label.textContent = `${profile.name} · ${profile.engine} · ${profile.database} · ${profile.host}:${profile.port} · read-only`;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "quiet danger-button";
    remove.textContent = t("databaseDelete");
    remove.addEventListener("click", async () => {
      if (!window.confirm(t("databaseDeleteConfirm"))) return;
      try {
        await api("/api/admin/database-profiles/" + encodeURIComponent(profile.id), { method: "DELETE" });
        await loadDatabaseProfiles();
      } catch (error) { setNotice("admin-notice", error.message, true); }
    });
    row.append(label, remove);
    list.append(row);
  }
  await loadDatabaseRuns();
}

async function loadDatabaseRuns() {
  const data = await api("/api/admin/database-runs");
  const list = $("database-run-list");
  list.replaceChildren();
  if (!data.runs.length) {
    const empty = document.createElement("p");
    empty.className = "small-note";
    empty.textContent = state.lang === "ar" ? "لا توجد طلبات مراجعة." : "No review requests yet.";
    list.append(empty);
    return;
  }
  const statusKeys = {
    awaiting_approval: "databaseRunPending", approved_not_run: "databaseRunApprovedNotRun", cancelled: "databaseRunCancelled"
  };
  for (const run of data.runs) {
    const row = document.createElement("div");
    row.className = "account-row";
    const details = document.createElement("details");
    const summary = document.createElement("summary");
    summary.textContent = `${run.profileName} · ${run.engine} · ${t(statusKeys[run.status] || "databaseRunUnknown")} · ${run.queryDigest.slice(0, 12)}`;
    const query = document.createElement("pre");
    query.className = "run-result";
    query.textContent = run.query;
    const reason = document.createElement("p");
    reason.className = "small-note";
    reason.textContent = t("databaseRunRequestReason") + ": " + run.requestReason;
    details.append(summary, query, reason);
    row.append(details);
    if (run.status === "awaiting_approval") {
      const approve = document.createElement("button");
      approve.type = "button";
      approve.className = "quiet";
      approve.textContent = t("databaseRunApprove");
      approve.addEventListener("click", async () => {
        if (!window.confirm(t("databaseRunApproveConfirm") + run.queryDigest.slice(0, 12))) return;
        const reasonText = window.prompt(t("databaseRunApprovalReason"), run.requestReason);
        if (reasonText === null) return;
        try {
          await api(`/api/admin/database-runs/${encodeURIComponent(run.id)}/approve`, {
            method: "POST", body: JSON.stringify({
              approval: "APPROVE LOCAL READ-ONLY QUERY", queryDigest: run.queryDigest, reason: reasonText
            })
          });
          await loadDatabaseRuns();
        } catch (error) { setNotice("admin-notice", error.message, true); }
      });
      const cancel = document.createElement("button");
      cancel.type = "button";
      cancel.className = "quiet danger-button";
      cancel.textContent = t("databaseRunCancel");
      cancel.addEventListener("click", async () => {
        if (!window.confirm(t("databaseRunCancelConfirm"))) return;
        try {
          await api(`/api/admin/database-runs/${encodeURIComponent(run.id)}/cancel`, { method: "POST", body: "{}" });
          await loadDatabaseRuns();
        } catch (error) { setNotice("admin-notice", error.message, true); }
      });
      row.append(approve, cancel);
    }
    list.append(row);
  }
}

$("database-engine").addEventListener("change", () => {
  $("database-port").value = $("database-engine").value === "mysql" ? "3306" : "5432";
});

$("database-profile-form").addEventListener("submit", async event => {
  event.preventDefault();
  try {
    await api("/api/admin/database-profiles", {
      method: "POST",
      body: JSON.stringify({
        name: $("database-profile-name").value,
        engine: $("database-engine").value,
        database: $("database-name").value,
        port: Number($("database-port").value),
        username: $("database-username").value,
        password: $("database-password").value,
        accessMode: "read-only"
      })
    });
    $("database-profile-form").reset();
    $("database-port").value = "5432";
    setNotice("admin-notice", t("databaseProfilesSaved"));
    await loadDatabaseProfiles();
  } catch (error) { setNotice("admin-notice", error.message, true); }
});

$("database-run-form").addEventListener("submit", async event => {
  event.preventDefault();
  try {
    await api("/api/admin/database-runs", {
      method: "POST",
      body: JSON.stringify({
        profileId: $("database-run-profile").value,
        sql: $("database-run-sql").value,
        reason: $("database-run-reason").value
      })
    });
    $("database-run-form").reset();
    setNotice("admin-notice", t("databaseRunQueued"));
    await loadDatabaseRuns();
  } catch (error) { setNotice("admin-notice", error.message, true); }
});

async function loadAuditEvents() {
  const data = await api("/api/admin/audit?limit=50");
  const list = $("audit-events");
  list.replaceChildren();
  if (!data.events.length) {
    const empty = document.createElement("p");
    empty.className = "small-note";
    empty.textContent = t("auditEmpty");
    list.append(empty);
    return;
  }
  const actionKeys = {
    "library.rule.create": "auditRuleCreate", "library.rule.update": "auditRuleUpdate",
    "library.rule.delete": "auditRuleDelete", "library.file.upload": "auditFileUpload",
    "library.file.delete": "auditFileDelete", "admin.member.create": "auditMemberCreate",
    "admin.member.enable": "auditMemberEnable", "admin.member.disable": "auditMemberDisable",
    "admin.member.recovery-code": "auditRecoveryCode", "admin.settings.update": "auditSettingsUpdate",
    "database.profile.create": "auditDatabaseProfileCreate", "database.profile.delete": "auditDatabaseProfileDelete",
    "database.run.request": "auditDatabaseRunRequest", "database.run.approve": "auditDatabaseRunApprove",
    "database.run.cancel": "auditDatabaseRunCancel"
  };
  const targetKeys = {
    rule: "auditRule", file: "auditFile", member: "auditMember", settings: "auditSettings",
    "database-profile": "auditDatabaseProfile", "database-run": "auditDatabaseRun"
  };
  const fieldKeys = { appearance: "auditFieldAppearance", paidServices: "auditFieldPaidServices", sandbox: "auditFieldSandbox" };
  for (const event of data.events) {
    const row = document.createElement("article");
    row.className = "audit-event";
    const action = document.createElement("strong");
    action.textContent = t(actionKeys[event.action] || "auditUnknown");
    const time = document.createElement("time");
    time.dateTime = event.at;
    const parsedAt = new Date(event.at);
    time.textContent = Number.isNaN(parsedAt.getTime()) ? event.at :
      parsedAt.toLocaleString(state.lang === "ar" ? "ar-EG" : "en-US");
    const details = document.createElement("span");
    details.textContent = t("auditActor") + ": " + event.actorName + " · " +
      t("auditTarget") + ": " + t(targetKeys[event.targetType] || "auditUnknown") +
      (event.targetId ? " · #" + event.targetId.slice(0, 8) : "") + " · " +
      t("auditScope") + ": " + (event.projectId ? t("auditProject") + " #" + event.projectId.slice(0, 8) : t("globalLabel"));
    row.append(action, time, details);
    if (event.fields?.length) {
      const fields = document.createElement("span");
      fields.className = "audit-event-fields";
      fields.textContent = event.fields.map(field => t(fieldKeys[field] || "auditUnknown")).join("، ");
      row.append(fields);
    }
    list.append(row);
  }
}

async function downloadAuditExport() {
  const response = await fetch("/api/admin/audit/export", { credentials: "same-origin" });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || "Request failed (" + response.status + ")");
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "abshdy-audit.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

async function loadMembers() {
  const data = await api("/api/admin/users");
  const list = $("account-list");
  list.replaceChildren();
  for (const member of data.users) {
    const row = document.createElement("div");
    row.className = "account-row";
    const label = document.createElement("span");
    const role = member.role === "owner" ? t("ownerRole") : t("memberRole");
    const status = member.active ? t("activeUser") : t("disabledUser");
    label.textContent = member.name + " · @" + member.username + " · " + role + " · " + status;
    row.append(label);
    if (member.role === "member") {
      const recovery = document.createElement("button");
      recovery.type = "button";
      recovery.className = "quiet";
      recovery.textContent = t("createRecoveryCode");
      recovery.addEventListener("click", async () => {
        recovery.disabled = true;
        try {
          const result = await api("/api/admin/users/" + encodeURIComponent(member.id) + "/recovery-code", {
            method: "POST", body: "{}"
          });
          showSecretCode(t("memberRecoveryTitle"), t("memberRecoveryDescription"), result.recoveryCode);
        } catch (error) {
          setNotice("admin-notice", error.message, true);
        } finally {
          recovery.disabled = false;
        }
      });
      row.append(recovery);
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "quiet";
      toggle.textContent = member.active ? t("disableMember") : t("enableMember");
      toggle.addEventListener("click", async () => {
        toggle.disabled = true;
        try {
          await api("/api/admin/users/" + encodeURIComponent(member.id), {
            method: "PATCH", body: JSON.stringify({ enabled: !member.active })
          });
          await loadMembers();
        } catch (error) {
          setNotice("admin-notice", error.message, true);
          toggle.disabled = false;
        }
      });
      row.append(toggle);
    }
    list.append(row);
  }
}

async function loadDevices() {
  const data = await api("/api/admin/devices");
  const select = $("job-device");
  const selected = select.value;
  select.replaceChildren();
  const active = data.devices.filter(device => !device.revoked);
  if (!active.length) select.add(new Option(state.lang === "ar" ? "لا توجد أجهزة" : "No devices enrolled", ""));
  active.forEach(device => select.add(new Option(
    device.name + (device.online ? " · online" : " · offline"),
    device.id
  )));
  if (active.length) select.add(new Option(t("jobAutoDevice"), "auto"));
  if (active.some(device => device.id === selected) || (selected === "auto" && active.length)) select.value = selected;
  const list = $("device-list");
  list.replaceChildren();
  active.forEach(device => {
    const item = document.createElement("div");
    item.className = "device-row";
    const label = document.createElement("span");
    label.textContent = device.name + " · " + (device.online ? "online" : "offline");
    item.append(label);
    list.append(item);
  });
}

async function loadJobs() {
  const data = await api("/api/admin/jobs");
  const list = $("job-list");
  list.replaceChildren();
  data.jobs.slice(0, 8).forEach(job => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "job-row quiet";
    button.textContent = job.status.toUpperCase() + " · " + job.id.slice(0, 8);
    button.onclick = async () => {
      try {
        const detail = await api("/api/admin/jobs/" + encodeURIComponent(job.id));
        const result = detail.job.result?.output || detail.job.error || detail.job.status;
        $("device-invite-output").textContent = result;
      } catch (error) { setNotice("admin-notice", error.message, true); }
    };
    list.append(button);
  });
}

$("account-form").addEventListener("submit", async event => {
  event.preventDefault();
  const button = $("account-form").querySelector("button[type=submit]");
  button.disabled = true;
  try {
    const result = await api("/api/admin/users", {
      method: "POST",
      body: JSON.stringify({
        name: $("account-name").value,
        username: $("account-username").value,
        password: $("account-password").value
      })
    });
    $("account-name").value = "";
    $("account-username").value = "";
    $("account-password").value = "";
    setNotice("admin-notice", t("memberCreated"));
    await loadMembers();
    if (result.recoveryCode) showSecretCode(t("memberRecoveryTitle"), t("memberRecoveryDescription"), result.recoveryCode);
  } catch (error) {
    setNotice("admin-notice", error.message, true);
  } finally {
    button.disabled = false;
  }
});

$("close-secret-code").addEventListener("click", () => $("secret-code-dialog").close());
$("copy-secret-code").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText($("secret-code-value").textContent);
    setNotice("secret-code-notice", t("copied"));
  } catch {
    $("secret-code-value").focus();
  }
});
$("open-password-change").addEventListener("click", () => {
  $("password-change-form").reset();
  setNotice("password-change-notice", "");
  $("password-change-dialog").showModal();
});
$("cancel-password-change").addEventListener("click", () => $("password-change-dialog").close());
$("password-change-form").addEventListener("submit", async event => {
  event.preventDefault();
  const currentPassword = $("current-password").value;
  const newPassword = $("new-password").value;
  if (newPassword !== $("confirm-password").value) {
    setNotice("password-change-notice", t("passwordMismatch"), true);
    return;
  }
  const submit = $("password-change-form").querySelector("button[type=submit]");
  submit.disabled = true;
  try {
    const result = await api("/api/auth/password/change", {
      method: "POST", body: JSON.stringify({ currentPassword, newPassword })
    });
    $("password-change-form").reset();
    $("password-change-dialog").close();
    showSecretCode(t("passwordChanged"), t("passwordRecoveryDescription"), result.recoveryCode);
  } catch (error) {
    setNotice("password-change-notice", error.message, true);
  } finally {
    submit.disabled = false;
  }
});
$("open-recovery-code").addEventListener("click", () => {
  $("recovery-code-form").reset();
  setNotice("recovery-code-notice", "");
  $("recovery-code-dialog").showModal();
});
$("cancel-recovery-code").addEventListener("click", () => $("recovery-code-dialog").close());
$("recovery-code-form").addEventListener("submit", async event => {
  event.preventDefault();
  const submit = $("recovery-code-form").querySelector("button[type=submit]");
  submit.disabled = true;
  try {
    const result = await api("/api/auth/recovery-code", {
      method: "POST", body: JSON.stringify({ currentPassword: $("recovery-code-current-password").value })
    });
    $("recovery-code-form").reset();
    $("recovery-code-dialog").close();
    showSecretCode(t("personalRecoveryTitle"), t("personalRecoveryDescription"), result.recoveryCode);
  } catch (error) {
    setNotice("recovery-code-notice", error.message, true);
  } finally {
    submit.disabled = false;
  }
});

$("create-device-invite").addEventListener("click", async () => {
  try {
    const data = await api("/api/admin/device-invites", { method: "POST", body: "{}" });
    $("device-invite-output").textContent = data.inviteToken + "\n" +
      (state.lang === "ar" ? "صالح لمرة واحدة لمدة 10 دقائق. لا تشاركه علنًا." : "Single-use invite; expires in 10 minutes. Do not share it publicly.");
  } catch (error) { setNotice("admin-notice", error.message, true); }
});
$("job-form").addEventListener("submit", async event => {
  event.preventDefault();
  try {
    const data = await api("/api/admin/jobs", {
      method: "POST",
      body: JSON.stringify({
        deviceId: $("job-device").value,
        model: $("job-model").value,
        mode: "chat",
        prompt: $("job-prompt").value
      })
    });
    $("job-prompt").value = "";
    const notice = data.routing ?
      t("jobAutoAssigned").replace(/\{(device|model)\}/g, (_, key) => key === "device" ? data.routing.deviceName : data.routing.model) :
      (state.lang === "ar" ? "تمت إضافة المهمة: " : "Task queued: ") + data.job.id.slice(0, 8);
    setNotice("admin-notice", notice);
    await Promise.all([loadDevices(), loadJobs()]);
  } catch (error) { setNotice("admin-notice", error.message, true); }
});
$("appearance-form").addEventListener("submit", async event => {
  event.preventDefault();
  try {
    const settings = await api("/api/admin/settings", {
      method: "POST", body: JSON.stringify({ appName: $("app-name").value, accent: $("accent").value })
    });
    document.documentElement.style.setProperty("--accent", settings.accent);
    setNotice("admin-notice", state.lang === "ar" ? "تم حفظ الإعدادات." : "Settings saved.");
    await refreshStatus();
  } catch (error) { setNotice("admin-notice", error.message, true); }
});
$("sandbox-form").addEventListener("submit", async event => {
  event.preventDefault();
  try {
    await api("/api/admin/settings", {
      method: "POST",
      body: JSON.stringify({ sandboxEnabled: true, approval: $("sandbox-approval").value })
    });
    $("sandbox-approval").value = "";
    setNotice("admin-notice", state.lang === "ar" ? "تم تفعيل Docker sandbox." : "Docker sandbox enabled.");
    await loadAdminSettings();
  } catch (error) { setNotice("admin-notice", error.message, true); }
});
$("disable-sandbox").addEventListener("click", async () => {
  try {
    await api("/api/admin/settings", { method: "POST", body: JSON.stringify({ sandboxEnabled: false }) });
    setNotice("admin-notice", state.lang === "ar" ? "تم إيقاف التنفيذ المعزول." : "Sandbox execution disabled.");
    await loadAdminSettings();
  } catch (error) { setNotice("admin-notice", error.message, true); }
});
$("refresh-audit").addEventListener("click", async () => {
  try { await loadAuditEvents(); }
  catch (error) { setNotice("admin-notice", error.message, true); }
});
$("export-audit").addEventListener("click", async () => {
  try {
    await downloadAuditExport();
    setNotice("admin-notice", state.lang === "ar" ? "تم تنزيل سجل التغييرات." : "Audit history downloaded.");
  } catch (error) { setNotice("admin-notice", error.message, true); }
});

$("sign-out").addEventListener("click", async () => {
  await api("/api/auth/logout", { method: "POST", body: "{}" }).catch(() => {});
  state.user = null; state.currentId = null; state.currentArchivedAt = null;
  state.projects=[]; state.conversations=[];
  selectView("home");
  showAuth(false);
});
$("refresh-status").addEventListener("click", refreshStatus);
$("language-toggle").addEventListener("click", () => {
  state.lang = state.lang === "ar" ? "en" : "ar";
  applyLanguage();
  refreshStatus();
  if (state.view === "admin") loadAuditEvents().catch(() => {});
  if (state.currentId) openConversation(state.currentId).catch(() => {});
});

async function boot() {
  initializeWorkspace();
  selectView("home");
  applyLanguage();
  try {
    await refreshStatus();
    const authenticated = await initializeAuth();
    if (authenticated) {
      await loadProjects();
      await loadConversations();
      await loadAdminSettings().catch(() => {});
    }
  } catch (error) {
    showAuth(true);
    setNotice("auth-notice", error.message, true);
  }
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("/service-worker.js").catch(() => {});
}
boot();

