#pragma once
#include "CoreMinimal.h"
#include "GameFramework/HUD.h"
#include "CrossingOpeningHUD.generated.h"
UCLASS()
class CROSSING_API ACrossingOpeningHUD:public AHUD{
 GENERATED_BODY()
public:
 virtual void DrawHUD()override;
 virtual void NotifyHitBoxClick(FName BoxName)override;
};
