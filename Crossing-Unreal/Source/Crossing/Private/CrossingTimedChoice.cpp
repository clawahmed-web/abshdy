#include "CrossingTimedChoice.h"
#include "Engine/World.h"
#include "TimerManager.h"
bool UCrossingTimedChoice::BeginChallenge(float Seconds){
 if(bActive||!GetWorld()||!FMath::IsFinite(Seconds)||Seconds<=0||Seconds>300.f)return false;
 bActive=true;GetWorld()->GetTimerManager().SetTimer(Handle,this,&UCrossingTimedChoice::Expire,Seconds,false);return true;
}
bool UCrossingTimedChoice::Submit(){
 if(!bActive||!GetWorld())return false;
 if(Remaining()<=0){Expire();return false;}
 Cancel();OnResolved.Broadcast(true);return true;
}
void UCrossingTimedChoice::Expire(){if(!bActive)return;Cancel();OnResolved.Broadcast(false);}
void UCrossingTimedChoice::Cancel(){bActive=false;if(GetWorld())GetWorld()->GetTimerManager().ClearTimer(Handle);}
float UCrossingTimedChoice::Remaining()const{return bActive&&GetWorld()?FMath::Max(0.f,GetWorld()->GetTimerManager().GetTimerRemaining(Handle)):0.f;}
void UCrossingTimedChoice::EndPlay(const EEndPlayReason::Type Reason){Cancel();Super::EndPlay(Reason);}
