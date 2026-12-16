#include "CrossingOpeningFrameSample.h"
#include <cassert>
#include <iostream>
#include <limits>
int main(){
 using namespace CrossingOpeningFrameSample;
 unsigned checks=0;
 for(int fps=1;fps<=240;++fps){
  Window w;
  for(int i=0;i<fps*2;++i){
   w.Add(1./fps);
   assert(std::abs(w.FPS()-fps)<1e-7);
   assert(std::abs(w.WorstMs()-1000./fps)<1e-7);
   assert(w.SlowPercent()==(fps<30?100.:0.)); ++checks;
  }
 }
 Window w;assert(!w.Add(0));assert(!w.Add(-1));assert(!w.Add(std::numeric_limits<double>::infinity()));assert(!w.Add(std::numeric_limits<double>::quiet_NaN()));assert(w.frames==0);
 assert(!w.Add(.5));assert(w.Add(.5));assert(w.FPS()==2.);assert(w.WorstMs()==500.);assert(w.SlowPercent()==100.);
 assert(SafeDelta(-1)==0&&SafeDelta(std::numeric_limits<float>::quiet_NaN())==0&&SafeDelta(std::numeric_limits<float>::infinity())==0&&SafeDelta(.1f)==.1f);
 std::cout<<checks<<" frame samples and 11 targeted checks passed\n";
}
