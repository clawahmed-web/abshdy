#include "CrossingNarrative.h"
#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"
IMPLEMENT_SIMPLE_AUTOMATION_TEST(FCrossingNarrativeTest,"Crossing.Story.DataGraph",EAutomationTestFlags::EditorContext|EAutomationTestFlags::EngineFilter)
bool FCrossingNarrativeTest::RunTest(const FString& Parameters){
 auto* Asset=NewObject<UCrossingStoryAsset>();
 Asset->StartNode=TEXT("Market");
 FCrossingNode Market;Market.Id=TEXT("Market");
 FCrossingChoice Help;Help.Id=TEXT("Help");Help.NextNode=TEXT("Yemen");Help.Relationship=TEXT("Yemen");Help.RelationshipDelta=150;Help.GrantedFlag=TEXT("Helped");
 FCrossingChoice Leave;Leave.Id=TEXT("Leave");Leave.NextNode=TEXT("Aseel");
 FCrossingChoice Hidden;Hidden.Id=TEXT("Hidden");Hidden.NextNode=TEXT("Yemen");Hidden.RequiredFlag=TEXT("Helped");
 Market.Choices={Help,Leave,Hidden};
 FCrossingNode Yemen;Yemen.Id=TEXT("Yemen");
 FCrossingNode Aseel;Aseel.Id=TEXT("Aseel");
 Asset->Nodes={Market,Yemen,Aseel};
 auto* System=NewObject<UCrossingNarrative>();
 TestTrue(TEXT("Valid graph"),System->Start(Asset));
 TestEqual(TEXT("Hidden choice excluded"),System->GetChoices().Num(),2);
 TestFalse(TEXT("Hidden choice rejected"),System->Choose(TEXT("Hidden")));
 TestTrue(TEXT("Help accepted"),System->Choose(TEXT("Help")));
 TestEqual(TEXT("Yemen destination"),System->GetState().Node,FName(TEXT("Yemen")));
 TestEqual(TEXT("Relationship clamped"),System->GetState().Relationships.FindRef(TEXT("Yemen")),100);
 TestTrue(TEXT("Flag granted"),System->GetState().Flags.Contains(TEXT("Helped")));
 TestFalse(TEXT("No choices at ending"),System->Choose(TEXT("Leave")));
 TestTrue(TEXT("Restart"),System->Start(Asset));
 TestTrue(TEXT("Leave accepted"),System->Choose(TEXT("Leave")));
 TestEqual(TEXT("Aseel destination"),System->GetState().Node,FName(TEXT("Aseel")));
 Asset->Nodes[0].Choices[0].NextNode=TEXT("Missing");
 FString Error;TestFalse(TEXT("Dangling destination rejected"),Asset->Validate(Error));
 return true;
}
#endif
