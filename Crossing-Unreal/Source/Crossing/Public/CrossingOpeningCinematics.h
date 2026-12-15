#pragma once
namespace CrossingOpeningCinematics {
struct Shot { float seconds; float startBack; float endBack; float startSide; float endSide; float height; };
inline constexpr Shot Shots[]={
 {3.0f,260.f,180.f,-95.f,45.f,110.f},
 {3.2f,250.f,170.f,100.f,-45.f,120.f},
 {3.5f,320.f,220.f,-110.f,55.f,155.f},
 {2.5f,210.f,280.f,70.f,20.f,110.f},
 {3.2f,280.f,200.f,-80.f,45.f,140.f},
 {2.8f,210.f,155.f,65.f,-35.f,95.f},
 {2.8f,180.f,130.f,-45.f,30.f,85.f},
 {3.5f,240.f,160.f,70.f,-45.f,125.f},
 {3.0f,190.f,260.f,-40.f,65.f,115.f},
 {3.0f,190.f,260.f,45.f,-65.f,115.f},
 {2.5f,155.f,210.f,-35.f,45.f,95.f},
 {2.5f,155.f,210.f,35.f,-45.f,95.f}
};
constexpr bool ValidStage(int stage){return stage>=0&&stage<12;}
constexpr float Progress(float elapsed,float duration){
 if(!(duration>0.f)||!(elapsed>0.f))return 0.f;
 return elapsed>=duration?1.f:elapsed/duration;
}
constexpr float Ease(float p){return p*p*(3.f-2.f*p);}
constexpr float Blend(float a,float b,float p){return a+(b-a)*Ease(p);}
constexpr bool Finished(float elapsed,float duration){return !(duration>0.f)||elapsed>=duration;}
constexpr bool CanAdvance(bool menu,bool cinematic,bool inRange){return !menu&&!cinematic&&inRange;}
}
