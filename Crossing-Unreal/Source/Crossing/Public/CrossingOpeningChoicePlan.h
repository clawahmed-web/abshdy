#pragma once
// Generated from approved CampaignOpening.json and OpeningChoiceLabels.json; no new story events.
namespace CrossingOpeningChoicePlan {
constexpr int Invalid=-1, Restart=-2;
struct Choice {int destination;const char* id;const char* en;const char* ar;};
struct Stage {int status;Choice choices[2];};
inline constexpr Stage Stages[]={
 {0,{{1,"approach","Approach the canal","اقترب من الترعة"},{3,"ignore","Go home","عد إلى المنزل"}}},
 {0,{{2,"canal","Continue the crossing","تابع العبور"},{Invalid,"","",""}}},
 {0,{{4,"help","Help the traveller","ساعد المسافر"},{5,"crime","Choose the crime route [off-screen]","اختر المسار الآخر"}}},
 {1,{{-2,"restart","Restart demo","ابدأ من جديد"},{Invalid,"","",""}}},
 {0,{{7,"woman_entry","Go to the palace","اذهب إلى القصر"},{Invalid,"","",""}}},
 {0,{{6,"arrest","Continue to prison","تابع إلى السجن"},{Invalid,"","",""}}},
 {0,{{10,"help_escape","Help Yamen","ساعد يامن"},{11,"stay","Stay in prison","ابق في السجن"}}},
 {0,{{8,"save","Save the king","أنقذ الملك"},{9,"leave","Let the king die","اترك الملك"}}},
 {2,{{-2,"restart","Restart demo","ابدأ من جديد"},{Invalid,"","",""}}},
 {2,{{-2,"restart","Restart demo","ابدأ من جديد"},{Invalid,"","",""}}},
 {2,{{-2,"restart","Restart demo","ابدأ من جديد"},{Invalid,"","",""}}},
 {2,{{-2,"restart","Restart demo","ابدأ من جديد"},{Invalid,"","",""}}},
};
constexpr bool ValidStage(int s){return s>=0&&s<12;}
constexpr Choice At(int s,int i){return ValidStage(s)&&i>=0&&i<2?Stages[s].choices[i]:Choice{Invalid,"","",""};}
constexpr bool Pending(int s){return ValidStage(s)&&Stages[s].status==2;}
constexpr bool Finished(int s){return ValidStage(s)&&Stages[s].status==1;}
}
