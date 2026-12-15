#include "CrossingNarrative.h"
#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"
IMPLEMENT_SIMPLE_AUTOMATION_TEST(FCrossingDimensionTest,"Crossing.Story.DimensionConsequences",EAutomationTestFlags::EditorContext|EAutomationTestFlags::EngineFilter)
bool FCrossingDimensionTest::RunTest(const FString& Parameters){
 auto* A=NewObject<UCrossingStoryAsset>();A->StartNode=TEXT("Start");
 FCrossingNode Start;Start.Id=TEXT("Start");Start.Dimension=TEXT("D01");
 FCrossingNode Gate;Gate.Id=TEXT("Gate");Gate.Dimension=TEXT("D01");
 FCrossingNode Sky;Sky.Id=TEXT("Sky");Sky.Dimension=TEXT("D03");Sky.ArrivalPower=TEXT("SkyPower");
 FCrossingNode Mirrors;Mirrors.Id=TEXT("Mirrors");Mirrors.Dimension=TEXT("D04");Mirrors.ArrivalPower=TEXT("MirrorPower");
 FCrossingNode Train;Train.Id=TEXT("Train");Train.Dimension=TEXT("D06");Train.ArrivalPower=TEXT("TrainPower");
 FCrossingNode Home;Home.Id=TEXT("Home");Home.Dimension=TEXT("Home");Home.bEnding=true;
 auto Choice=[](const TCHAR* Id,const TCHAR* Next){FCrossingChoice C;C.Id=Id;C.NextNode=Next;return C;};
 auto Drink=Choice(TEXT("drink"),TEXT("Gate"));Drink.EffectMeter=TEXT("RestroomNeed");Drink.EffectDelta=1;Drink.DelayWorldChanges=2;
 Start.Choices={Drink,Choice(TEXT("skip"),TEXT("Gate"))};
 Gate.Choices={Choice(TEXT("sky"),TEXT("Sky")),Choice(TEXT("mirrors"),TEXT("Mirrors"))};
 Sky.Choices={Choice(TEXT("train"),TEXT("Train"))};
 Mirrors.Choices={Choice(TEXT("train"),TEXT("Train"))};
 auto HomeChoice=Choice(TEXT("home"),TEXT("Home"));HomeChoice.RequiredPower=TEXT("SkyPower");
 Train.Choices={HomeChoice,Choice(TEXT("return_mirrors"),TEXT("Mirrors"))};
 A->Nodes={Start,Gate,Sky,Mirrors,Train,Home};
 auto* S=NewObject<UCrossingNarrative>();
 TestTrue(TEXT("start"),S->Start(A));TestTrue(TEXT("drink"),S->Choose(TEXT("drink")));
 TestEqual(TEXT("same dimension no advance"),S->GetState().WorldTransitions,0);
 TestTrue(TEXT("non-sequential D03"),S->Choose(TEXT("sky")));
 TestEqual(TEXT("one transition not due"),S->GetState().Meters.FindRef(TEXT("RestroomNeed")),0);
 TestTrue(TEXT("D06 after D03"),S->Choose(TEXT("train")));
 TestEqual(TEXT("two crossings trigger need"),S->GetState().Meters.FindRef(TEXT("RestroomNeed")),1);
 TestTrue(TEXT("retained sky power"),S->GetState().Powers.Contains(TEXT("SkyPower")));
 TestTrue(TEXT("power unlocks route"),S->Choose(TEXT("home")));
 TestTrue(TEXT("restart"),S->Start(A));S->Choose(TEXT("skip"));S->Choose(TEXT("mirrors"));S->Choose(TEXT("train"));
 TestEqual(TEXT("skip has no consequence"),S->GetState().Meters.FindRef(TEXT("RestroomNeed")),0);
 TestFalse(TEXT("other route lacks sky power"),S->Choose(TEXT("home")));
 TestTrue(TEXT("can revisit dimension"),S->Choose(TEXT("return_mirrors")));
 TestEqual(TEXT("revisit counts as transition"),S->GetState().WorldTransitions,3);
 return true;
}
#endif
