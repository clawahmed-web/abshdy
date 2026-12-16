#include "CrossingBuildOpeningAnimGraphsCommandlet.h"
#include "CrossingOpeningAnimInstance.h"
#include "CrossingAppearanceProfile.h"
#include "CrossingOpeningClipPolicy.h"
#include "CrossingOpeningPlaybackPolicy.h"
#include "Animation/AnimBlueprint.h"
#include "Animation/AnimBlueprintGeneratedClass.h"
#include "Animation/AnimSequence.h"
#include "Animation/AnimSequenceBase.h"
#include "Animation/Skeleton.h"
#include "AnimGraphNode_BlendListByInt.h"
#include "AnimGraphNode_Root.h"
#include "AnimGraphNode_SequencePlayer.h"
#include "AssetToolsModule.h"
#include "AssetRegistry/AssetRegistryModule.h"
#include "EdGraph/EdGraph.h"
#include "EdGraph/EdGraphNode.h"
#include "EdGraph/EdGraphPin.h"
#include "EdGraph/EdGraphSchema.h"
#include "Engine/SkeletalMesh.h"
#include "Factories/AnimBlueprintFactory.h"
#include "K2Node_VariableGet.h"
#include "Kismet2/KismetEditorUtilities.h"
#include "Misc/FileHelper.h"
#include "Misc/PackageName.h"
#include "Misc/Paths.h"
#include "Serialization/JsonSerializer.h"
#include "Serialization/JsonReader.h"
#include "Dom/JsonObject.h"
#include "UObject/Package.h"
#include "UObject/SavePackage.h"
#include "Modules/ModuleManager.h"

IMPLEMENT_MODULE(FDefaultModuleImpl, CrossingEditor)

namespace {
constexpr const TCHAR* Roles[]={TEXT("Khaled"),TEXT("Traveller"),TEXT("GuardWest"),TEXT("GuardEast"),TEXT("King"),TEXT("Yamen")};
constexpr const TCHAR* States[]={TEXT("Idle"),TEXT("Walk"),TEXT("Run"),TEXT("Jump"),TEXT("Fall"),TEXT("Land"),TEXT("Climb"),TEXT("Vault"),TEXT("Cast"),TEXT("Guard"),TEXT("Dodge"),TEXT("React")};
static_assert(UE_ARRAY_COUNT(States)==CrossingOpeningClipPolicy::Count);
struct FRoleAssets {
 FString Role,Folder,BlueprintName,ProfileName;
 USkeletalMesh* Mesh=nullptr;
 TArray<UAnimSequence*> Clips;
};
bool SaveAsset(UObject* Asset){
 UPackage* Package=Asset->GetOutermost();
 Package->MarkPackageDirty();
 const FString Filename=FPackageName::LongPackageNameToFilename(Package->GetName(),FPackageName::GetAssetPackageExtension());
 FSavePackageArgs Args;Args.TopLevelFlags=RF_Public|RF_Standalone;
 return UPackage::SavePackage(Package,Asset,*Filename,Args);
}
bool Link(UEdGraph* Graph,UEdGraphPin* A,UEdGraphPin* B){
 return A&&B&&Graph->GetSchema()->TryCreateConnection(A,B);
}
UEdGraphPin* SinglePin(UEdGraphNode* Node,EEdGraphPinDirection Direction){
 UEdGraphPin* Found=nullptr;
 for(auto* Pin:Node->Pins)if(Pin&&Pin->Direction==Direction&&!Pin->bHidden){
  if(Found)return nullptr;
  Found=Pin;
 }
 return Found;
}
UAnimBlueprint* BuildGraph(const FRoleAssets& Assets){
 auto* Factory=NewObject<UAnimBlueprintFactory>();
 Factory->TargetSkeleton=Assets.Mesh->GetSkeleton();
 Factory->ParentClass=UCrossingOpeningAnimInstance::StaticClass();
 auto& Tools=FModuleManager::LoadModuleChecked<FAssetToolsModule>("AssetTools").Get();
 auto* BP=Cast<UAnimBlueprint>(Tools.CreateAsset(Assets.BlueprintName,Assets.Folder,UAnimBlueprint::StaticClass(),Factory));
 if(!BP)return nullptr;
 TArray<UEdGraph*> Graphs;BP->GetAllGraphs(Graphs);
 UEdGraph* Graph=nullptr;UAnimGraphNode_Root* Root=nullptr;
 for(auto* G:Graphs)if(G&&G->GetFName()==FName(TEXT("AnimGraph"))){
  Graph=G;
  for(const auto& N:G->Nodes)if(auto* R=Cast<UAnimGraphNode_Root>(N.Get())){Root=R;break;}
 }
 if(!Graph||!Root||Graph->Nodes.Num()!=1)return nullptr;
 FGraphNodeCreator<UAnimGraphNode_BlendListByInt> BlendCreator(*Graph);
 auto* Blend=BlendCreator.CreateNode();Blend->NodePosX=400;Blend->NodePosY=0;BlendCreator.Finalize();
 for(int I=0;I<CrossingOpeningClipPolicy::Count&&!Blend->FindPin(TEXT("BlendPose_11"));++I)Blend->AddPinToBlendList();
 if(!Blend->FindPin(TEXT("BlendPose_11"))||Blend->FindPin(TEXT("BlendPose_12")))return nullptr;
 Root->NodePosX=800;Root->NodePosY=0;
 if(!Link(Graph,SinglePin(Blend,EGPD_Output),SinglePin(Root,EGPD_Input)))return nullptr;
 FGraphNodeCreator<UK2Node_VariableGet> IndexCreator(*Graph);
 auto* Index=IndexCreator.CreateNode();
 Index->VariableReference.SetSelfMember(GET_MEMBER_NAME_CHECKED(UCrossingOpeningAnimInstance,ActiveMotionIndex));
 Index->NodePosX=0;Index->NodePosY=-160;IndexCreator.Finalize();
 if(!Link(Graph,Index->GetValuePin(),Blend->FindPin(TEXT("ActiveChildIndex"))))return nullptr;
 for(int I=0;I<Assets.Clips.Num();++I){
  FGraphNodeCreator<UAnimGraphNode_SequencePlayer> PlayerCreator(*Graph);
  auto* Player=PlayerCreator.CreateNode();
  Player->NodePosX=0;Player->NodePosY=I*180;
  Player->SetAnimationAsset(Assets.Clips[I]);
  Player->Node.SetLoopAnimation(CrossingOpeningClipPolicy::Loop(I));
  PlayerCreator.Finalize();
  if(auto* LoopPin=Player->FindPin(TEXT("bLoopAnimation")))
   Graph->GetSchema()->TrySetDefaultValue(*LoopPin,CrossingOpeningClipPolicy::Loop(I)?TEXT("true"):TEXT("false"));
  const FName PosePin(*FString::Printf(TEXT("BlendPose_%d"),I));
  if(!Link(Graph,SinglePin(Player,EGPD_Output),Blend->FindPin(PosePin)))return nullptr;
  auto* TimePin=Blend->FindPin(*FString::Printf(TEXT("BlendTime_%d"),I));
  if(!TimePin)return nullptr;
  Graph->GetSchema()->TrySetDefaultValue(*TimePin,FString::SanitizeFloat(CrossingOpeningPlaybackPolicy::BlendSeconds(I)));
  if(I==1||I==2){
   auto* RatePin=Player->FindPin(TEXT("PlayRate"));
   if(!RatePin||RatePin->bHidden){UE_LOG(LogTemp,Error,TEXT("Expose sequence player PlayRate pin"));return nullptr;}
   FGraphNodeCreator<UK2Node_VariableGet> RateCreator(*Graph);
   auto* Rate=RateCreator.CreateNode();
   Rate->VariableReference.SetSelfMember(I==1?GET_MEMBER_NAME_CHECKED(UCrossingOpeningAnimInstance,WalkPlayRate):GET_MEMBER_NAME_CHECKED(UCrossingOpeningAnimInstance,RunPlayRate));
   Rate->NodePosX=-320;Rate->NodePosY=I*180;RateCreator.Finalize();
   if(!Link(Graph,Rate->GetValuePin(),RatePin))return nullptr;
  }
 }
 FKismetEditorUtilities::CompileBlueprint(BP);
 auto* Class=Cast<UAnimBlueprintGeneratedClass>(BP->GeneratedClass);
 if(BP->Status==BS_Error||!Class||Class->GetTargetSkeleton()!=Assets.Mesh->GetSkeleton())return nullptr;
 auto* Defaults=Cast<UCrossingOpeningAnimInstance>(Class->GetDefaultObject());
 if(!Defaults)return nullptr;
 for(int I=0;I<Assets.Clips.Num();++I)Defaults->MotionClips.Add(static_cast<ECrossingMotionState>(I),Assets.Clips[I]);
 return SaveAsset(BP)?BP:nullptr;
}
}

UCrossingBuildOpeningAnimGraphsCommandlet::UCrossingBuildOpeningAnimGraphsCommandlet(){
 IsClient=false;IsServer=false;IsEditor=true;LogToConsole=true;
}
int32 UCrossingBuildOpeningAnimGraphsCommandlet::Main(const FString& Params){
 (void)Params;
 FString Input;
 if(!FFileHelper::LoadFileToString(Input,*(FPaths::ProjectSavedDir()/TEXT("OpeningCharacterImport.json"))))return 1;
 TArray<TSharedPtr<FJsonValue>> Rows;
 if(!FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Input),Rows))return 2;
 TArray<FRoleAssets> All;
 for(const TCHAR* Role:Roles){
  FRoleAssets A;A.Role=Role;
  A.Folder=FString(TEXT("/Game/Generated/OpeningArt/Characters/"))+Role+TEXT("/AnimationBlueprints");
  A.BlueprintName=FString(TEXT("ABP_"))+Role;
  A.ProfileName=FString(TEXT("DA_"))+Role+TEXT("_Candidate");
  if(FPackageName::DoesPackageExist((A.Folder+TEXT("/")+A.BlueprintName))||FPackageName::DoesPackageExist((A.Folder+TEXT("/")+A.ProfileName))){
   UE_LOG(LogTemp,Error,TEXT("Staging graph/profile exists: %s"),Role);return 3;
  }
  int32 Matches=0;
  for(const auto& Value:Rows){
   if(!Value.IsValid()||Value->Type!=EJson::Object)continue;
   const auto Obj=Value->AsObject();FString Name,MeshPath;
   if(Obj->TryGetStringField(TEXT("role"),Name)&&Name==Role){
    ++Matches;if(Obj->TryGetStringField(TEXT("mesh"),MeshPath))A.Mesh=LoadObject<USkeletalMesh>(nullptr,*MeshPath);
   }
  }
  if(Matches!=1||!A.Mesh||!A.Mesh->GetSkeleton()||A.Mesh->GetLODNum()<3)return 4;
  for(const TCHAR* State:States){
   const FString Path=FString(TEXT("/Game/Generated/OpeningArt/Characters/"))+Role+TEXT("/Animations/")+State+TEXT(".")+State;
   auto* Clip=LoadObject<UAnimSequence>(nullptr,*Path);
   if(!Clip||Clip->GetSkeleton()!=A.Mesh->GetSkeleton()||Clip->GetPlayLength()<=0.f){
    UE_LOG(LogTemp,Error,TEXT("Missing/incompatible clip: %s"),*Path);return 5;
   }
   A.Clips.Add(Clip);
  }
  All.Add(MoveTemp(A));
 }
 for(const auto& A:All){
  auto* BP=BuildGraph(A);
  if(!BP){UE_LOG(LogTemp,Error,TEXT("Graph compile/save failed: %s"),*A.Role);return 6;}
  const FString PackageName=(A.Folder+TEXT("/")+A.ProfileName);
  auto* Package=CreatePackage(*PackageName);
  auto* Profile=NewObject<UCrossingAppearanceProfile>(Package,*A.ProfileName,RF_Public|RF_Standalone);
  Profile->CharacterId=FName(*A.Role);Profile->Body=A.Mesh;Profile->Animation=BP->GeneratedClass;
  Profile->MinimumLODCount=3;Profile->ForcedLOD=0;Profile->bRequireAnimationBlueprint=true;Profile->bRequireCompleteOpeningClips=true;
  USkeletalMesh* ResolvedMesh=nullptr;TSubclassOf<UAnimInstance> ResolvedAnim;FString Error;
  if(!Profile->ResolveForRole(Profile->CharacterId,ResolvedMesh,ResolvedAnim,Error)){
   UE_LOG(LogTemp,Error,TEXT("Profile validation failed: %s"),*Error);return 7;
  }
  FAssetRegistryModule::AssetCreated(Profile);
  if(!SaveAsset(Profile))return 8;
  UE_LOG(LogTemp,Display,TEXT("Created staging graph/profile: %s (review mesh transform before promotion)"),*A.Role);
 }
 return 0;
}
