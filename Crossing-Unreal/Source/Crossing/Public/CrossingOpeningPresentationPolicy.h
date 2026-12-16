#pragma once
namespace CrossingOpeningPresentationPolicy {
constexpr double Square(double x){return x*x;}
constexpr bool Nearby(bool wasNear,double distanceSquared){
 return distanceSquared>=0.0&&distanceSquared<=Square(wasNear?320.0:240.0);
}
constexpr bool AvoidNeighbour(double beforeSquared,double afterSquared,double verticalGap){
 return verticalGap>=-100.0&&verticalGap<=100.0&&beforeSquared>=0.0&&afterSquared>=0.0&&afterSquared<Square(55.0)&&afterSquared<beforeSquared;
}
constexpr bool Walking(bool wasWalking,float speed){return speed>=(wasWalking?3.f:7.f);}
constexpr float Clamp01(float x){return !(x>=0.f)?0.f:x>1.f?1.f:x;}
struct Lighting {float sun,sky;};
constexpr Lighting Light(bool indoors,float daylight,float weather){
 const float d=Clamp01(daylight),w=Clamp01(weather);
 return indoors?Lighting{.08f+.12f*d,.22f+.12f*d}:Lighting{(.08f+2.92f*d)*w,(.12f+.48f*d)*w};
}
}
