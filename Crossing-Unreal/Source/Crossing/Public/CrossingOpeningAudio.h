#pragma once
#include "CrossingOpeningWeather.h"
#include "CrossingOpeningQuests.h"
namespace CrossingOpeningAudio {
enum class Bed { None, FarmDay, FarmNight, Canal, DesertWind, CityDay, CityNight, Interior };
enum class Weather { None, Rain, Wind };
enum class Score { None, Exploration, Mystery, Tension, Trust, Royal };
struct Mix { Bed bed; Weather weather; Score score; };
constexpr Mix Select(int stage,int minute,unsigned memory,bool menu){
 using namespace CrossingOpeningWeather;
 if(menu||!CrossingOpeningClock::Valid(minute)||!CrossingOpeningRelationships::Valid(stage,memory))return {Bed::None,Weather::None,Score::None};
 const auto region=ForStage(stage);
 const auto kind=At(region,minute);
 const bool night=CrossingOpeningClock::Night(minute);
 const Bed bed=stage==1?Bed::Canal:region==Region::Farm?(night?Bed::FarmNight:Bed::FarmDay):region==Region::Desert?Bed::DesertWind:region==Region::City?(night?Bed::CityNight:Bed::CityDay):Bed::Interior;
 const Weather weather=kind==Kind::Rain?Weather::Rain:kind==Kind::Dust?Weather::Wind:Weather::None;
 using CrossingOpeningQuests::Event;
 const auto event=CrossingOpeningQuests::CurrentEvent(stage,memory);
 const Score score=event==Event::Arrest||stage==5?Score::Tension:event==Event::YamenTrust||event==Event::PersonalWelcome?Score::Trust:event==Event::CourtAudience||event==Event::RoyalRecognition||stage==9?Score::Royal:stage==1||stage==2||stage==6||stage==10||stage==11?Score::Mystery:Score::Exploration;
 return {bed,weather,score};
}
constexpr float Gain(Bed b){return b==Bed::None?0.f:.32f;}
constexpr float Gain(Weather w){return w==Weather::None?0.f:.25f;}
constexpr float Gain(Score s){return s==Score::None?0.f:.20f;}
}
