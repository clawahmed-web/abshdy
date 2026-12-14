#include "MarketStory.h"
#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"
IMPLEMENT_SIMPLE_AUTOMATION_TEST(FMarketStoryTest, "Crossing.Story.MarketBranches", EAutomationTestFlags::EditorContext | EAutomationTestFlags::EngineFilter)
bool FMarketStoryTest::RunTest(const FString& Parameters) {
    UMarketStory* Story = NewObject<UMarketStory>(GetTransientPackage());
    TestFalse(TEXT("Cannot choose before witnessing quarrel"), Story->ChooseIntervention(true));
    TestTrue(TEXT("Observe quarrel"), Story->ObserveQuarrel());
    TestTrue(TEXT("Intervene"), Story->ChooseIntervention(true));
    TestTrue(TEXT("Yemen route"), Story->GetStage() == EMarketStage::MeetYemen);
    TestFalse(TEXT("Choice cannot change after commitment"), Story->ChooseIntervention(false));
    Story->RestartStory();
    TestTrue(TEXT("Observe after restart"), Story->ObserveQuarrel());
    TestTrue(TEXT("Walk away"), Story->ChooseIntervention(false));
    TestTrue(TEXT("Aseel route"), Story->GetStage() == EMarketStage::MeetAseel);
    return true;
}
#endif
