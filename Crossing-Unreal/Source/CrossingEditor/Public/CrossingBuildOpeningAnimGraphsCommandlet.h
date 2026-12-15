#pragma once
#include "Commandlets/Commandlet.h"
#include "CrossingBuildOpeningAnimGraphsCommandlet.generated.h"
UCLASS()
class UCrossingBuildOpeningAnimGraphsCommandlet : public UCommandlet {
 GENERATED_BODY()
public:
 UCrossingBuildOpeningAnimGraphsCommandlet();
 virtual int32 Main(const FString& Params) override;
};
