#include "CrossingGameMode.h"
#include "CrossingCharacter.h"
#include "CrossingMarketHUD.h"
ACrossingGameMode::ACrossingGameMode(){DefaultPawnClass=ACrossingCharacter::StaticClass();HUDClass=ACrossingMarketHUD::StaticClass();}
