#pragma once
#include "CoreMinimal.h"
#include "BehaviorTree/BTTaskNode.h"
#include "BTTask_CrossingCivilianHold.generated.h"

// Optional authored civilian Behavior Tree task: pause the local routine for a bounded interval.
UCLASS()
class CROSSING_API UBTTask_CrossingCivilianHold:public UBTTaskNode{
 GENERATED_BODY()
public:
 UBTTask_CrossingCivilianHold();
 UPROPERTY(EditAnywhere,Category="Civilian",meta=(ClampMin="0.1",ClampMax="5.0")) float HoldSeconds=2.f;
protected:
 virtual EBTNodeResult::Type ExecuteTask(UBehaviorTreeComponent& OwnerComp,uint8* NodeMemory)override;
};
