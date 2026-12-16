#pragma once
#include <cmath>
namespace CrossingOpeningFrameSample {
struct Window {
 double seconds=0., worst=0.; unsigned frames=0, slow=0;
 bool Add(double delta){
  if(!std::isfinite(delta)||delta<=0.)return false;
  seconds+=delta; if(delta>worst)worst=delta;
  ++frames; if(delta>1./30.)++slow;
  return seconds>=1.;
 }
 double FPS()const{return seconds>0.?frames/seconds:0.;}
 double WorstMs()const{return worst*1000.;}
 double SlowPercent()const{return frames?100.*slow/frames:0.;}
};
inline float SafeDelta(float delta){return std::isfinite(delta)&&delta>0.f?delta:0.f;}
}
