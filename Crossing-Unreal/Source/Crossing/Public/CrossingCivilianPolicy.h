#pragma once
namespace CrossingCivilianPolicy {
enum class State { Rest, Routine, Greet, Wait };
constexpr State Select(bool dormant,bool paused,bool held,bool nearby,bool hasGoal,bool blocked){
 return dormant||paused?State::Rest:held?State::Wait:nearby?State::Greet:blocked?State::Wait:hasGoal?State::Routine:State::Rest;
}
constexpr bool LocalPoint(double distanceSquared){return distanceSquared>=0&&distanceSquared<=180.0*180.0;}
constexpr bool UsePath(bool complete,int points,bool local){return complete&&points>=2&&points<=16&&local;}
constexpr float Retry(bool blocked){return blocked?1.5f:1.0f;}
constexpr float Hold(float seconds){return seconds<.1f?.1f:seconds>5.f?5.f:seconds;}
}
