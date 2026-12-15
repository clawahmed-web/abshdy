#include "BTTask_CrossingCivilianHold.h"
#include "BehaviorTree/BehaviorTreeComponent.h"
#include "AIController.h"
#include "CrossingNPC.h"
UBTTask_CrossingCivilianHold::UBTTask_CrossingCivilianHold(){NodeName=TEXT("Crossing: Civilian hold");}
EBTNodeResult::Type UBTTask_CrossingCivilianHold::ExecuteTask(UBehaviorTreeComponent& OwnerComp,uint8* NodeMemory){
 (void)NodeMemory;
 auto* AI=OwnerComp.GetAIOwner();
 auto* NPC=AI?Cast<ACrossingNPC>(AI->GetPawn()):nullptr;
 return NPC&&NPC->HoldOpeningRoutine(HoldSeconds)?EBTNodeResult::Succeeded:EBTNodeResult::Failed;
}
