#pragma once
namespace CrossingOpeningStreaming {
enum class Cell { Farm, DesertGate, Palace, Prison, Invalid };
constexpr Cell ForStage(int s){return s==0||s==1||s==3?Cell::Farm:s==2||s==4||s==5?Cell::DesertGate:s==7||s==8||s==9?Cell::Palace:s==6||s==10||s==11?Cell::Prison:Cell::Invalid;}
struct Plan { bool load; bool unloadAfterMove; bool allowed; };
constexpr Plan Transition(Cell from,Cell to){return to==Cell::Invalid?Plan{false,false,false}:Plan{from!=to,from!=to&&from!=Cell::Invalid,true};}
constexpr int ResidentBudget(bool transitioning){return transitioning?2:1;}
struct Profile { int fps; int texturePoolMB; int rainLimit; int screenPercentage; int quality; };
constexpr Profile PlatformProfile(bool mobile){return mobile?Profile{30,256,20,75,0}:Profile{60,1536,48,100,2};}
}
