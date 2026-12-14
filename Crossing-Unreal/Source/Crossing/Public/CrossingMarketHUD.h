#pragma once
#include "CoreMinimal.h"
#include "GameFramework/HUD.h"
#include "CrossingMarketHUD.generated.h"
UCLASS()
class CROSSING_API ACrossingMarketHUD : public AHUD {
 GENERATED_BODY()
public:
 virtual void DrawHUD() override;
};
