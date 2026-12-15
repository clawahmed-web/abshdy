#pragma once
namespace CrossingOpeningDialogue {
struct Line { const char* key; const char* speaker; const char* en; const char* ar; float seconds; };
inline constexpr Line Lines[]={
 {"Farm","Narrator","Khaled sees a strange light coming from the canal.","يرى خالد ضوءًا غريبًا قادمًا من الترعة.",4.f},
 {"Canal","Narrator","His reflection appears. A hand pulls him into the water.","يظهر انعكاسه، وتسحبه يد إلى الماء.",5.f},
 {"Desert","Narrator","A lone traveller asks Khaled for help.","يطلب مسافر وحيد المساعدة من خالد.",4.f},
 {"HomeEnd","Narrator","Khaled goes home. This journey ends.","يعود خالد إلى منزله. تنتهي هذه الرحلة.",4.f},
 {"CityEntry","Narrator","The guards let them enter the city.","يسمح الحراس لهما بدخول المدينة.",4.f},
 {"Arrest","Narrator","The guards detain Khaled.","يحتجز الحراس خالدًا.",3.f},
 {"Prison","Narrator","Yamen wants to escape.","يريد يمن الخروج من السجن.",3.f},
 {"King","Narrator","The king is dying. Khaled knows a way to save him.","الملك يحتضر، وخالد يعرف طريقة لإنقاذه.",5.f},
 {"RoyalStatus","Narrator","Khaled earns standing at the royal court.","يحظى خالد بمكانة في البلاط الملكي.",4.f},
 {"Coronation","Narrator","Khaled enters the coronation path.","يدخل خالد مسار التتويج.",3.f},
 {"EscapePending","Narrator","Escape route selected. Continuation pending.","تم اختيار مسار الخروج. الاستكمال لاحقًا.",4.f},
 {"StayPending","Narrator","Prison route selected. Continuation pending.","تم اختيار مسار البقاء. الاستكمال لاحقًا.",4.f},
 {"TravellerQuestion","Traveller","I know people beyond the city gate.","أعرف أشخاصًا وراء بوابة المدينة.",4.f},
 {"CityIntroduction","Traveller","I will introduce you personally.","سأقدمك إليهم بنفسي.",3.f},
 {"YamenQuestion","Yamen","I want a chance to start again.","أريد فرصة لأبدأ من جديد.",3.f},
 {"YamenPromise","Yamen","Thank you for listening.","شكرًا لأنك استمعت إليّ.",3.f}
};
constexpr int Select(int stage,unsigned memory){
 if(stage<0||stage>11)return -1;
 if(stage==2&&(memory&1u))return 12;
 if(stage==4&&(memory&4u))return 13;
 if(stage==6&&(memory&8u))return 15;
 if(stage==6&&(memory&2u))return 14;
 return stage;
}
// A deliberately approximate jaw envelope, not phoneme alignment.
constexpr float Jaw(float elapsed,float duration,bool playing){
 if(!playing||!(elapsed>=0.f)||elapsed>=duration||elapsed>300.f)return 0.f;
 const int step=static_cast<int>(elapsed*12.f)%6;
 return step==0||step==5?0.f:step==1||step==4?.25f:.65f;
}
}
