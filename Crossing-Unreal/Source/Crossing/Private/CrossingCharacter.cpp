#include "CrossingCharacter.h"
#include "CrossingOpeningGameMode.h"
#include "CrossingOpeningMotion.h"
#include "CrossingAppearanceProfile.h"
#include "Engine/SkeletalMesh.h"
#include "Animation/AnimBlueprintGeneratedClass.h"
#include "MarketStory.h"
#include "CrossingChapterDirector.h"
#include "MarketEncounter.h"
#include "CrossingInspectable.h"
#include "CrossingTimedChoice.h"
#include "CrossingNarrative.h"
#include "CrossingPlayerController.h"
#include "Camera/CameraComponent.h"
#include "GameFramework/SpringArmComponent.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "Components/InputComponent.h"
#include "Components/SkeletalMeshComponent.h"
#include "Animation/AnimInstance.h"
#include "Engine/GameInstance.h"
#include "Engine/World.h"
#include "EngineUtils.h"
#include "Components/StaticMeshComponent.h"
#include "Components/SphereComponent.h"
#include "UObject/ConstructorHelpers.h"
#include "Engine/StaticMesh.h"
#include "GameFramework/Controller.h"
#include "Components/CapsuleComponent.h"
ACrossingCharacter::ACrossingCharacter() {
 PrimaryActorTick.bCanEverTick=true;
 Challenge=CreateDefaultSubobject<UCrossingTimedChoice>(TEXT("PracticeChallenge"));
 static ConstructorHelpers::FObjectFinder<UStaticMesh> CubeAsset(TEXT("/Engine/BasicShapes/Cube.Cube"));
 static ConstructorHelpers::FObjectFinder<UStaticMesh> SphereAsset(TEXT("/Engine/BasicShapes/Sphere.Sphere"));
 PreviewCube=CubeAsset.Object; PreviewSphere=SphereAsset.Object;
 bUseControllerRotationYaw=false;
 GetCharacterMovement()->bOrientRotationToMovement=true;
 GetCharacterMovement()->RotationRate=FRotator(0,540,0);
 GetCharacterMovement()->MaxAcceleration=1400.f;
 GetCharacterMovement()->BrakingDecelerationWalking=1400.f;
 GetCharacterMovement()->JumpZVelocity=420.f;
 GetCharacterMovement()->AirControl=.25f;
 GetCharacterMovement()->MaxWalkSpeed=WalkSpeed;
 CameraBoom=CreateDefaultSubobject<USpringArmComponent>(TEXT("CameraBoom"));
 CameraBoom->SetupAttachment(RootComponent);
 CameraBoom->TargetArmLength=310.f;
 CameraBoom->SocketOffset=FVector(0,55,65);
 CameraBoom->bUsePawnControlRotation=true;
 CameraBoom->bDoCollisionTest=true;
 CameraBoom->ProbeSize=12.f;
 CameraBoom->bEnableCameraLag=true;
 CameraBoom->CameraLagSpeed=12.f;
 FollowCamera=CreateDefaultSubobject<UCameraComponent>(TEXT("FollowCamera"));
 FollowCamera->SetupAttachment(CameraBoom,USpringArmComponent::SocketName);
 FollowCamera->bUsePawnControlRotation=false;
 FollowCamera->SetFieldOfView(75.f);
}
void ACrossingCharacter::SetupPlayerInputComponent(UInputComponent* Input) {
 Super::SetupPlayerInputComponent(Input);
 Input->BindAction("Jump",IE_Pressed,this,&ACrossingCharacter::StartJump);
 Input->BindAction("Jump",IE_Released,this,&ACrossingCharacter::ReleaseJump);
 Input->BindAction("ResetCamera",IE_Pressed,this,&ACrossingCharacter::ResetCamera);
 Input->BindAction("RestartAdventure",IE_Pressed,this,&ACrossingCharacter::RestartAdventure);
 Input->BindAxis("CameraZoom",this,&ACrossingCharacter::ZoomCamera);
 Input->BindAction("QuickSave",IE_Pressed,this,&ACrossingCharacter::QuickSave);
 Input->BindAction("PracticeChallenge",IE_Pressed,this,&ACrossingCharacter::TogglePracticeChallenge);
 Input->BindAction("RevealClue",IE_Pressed,this,&ACrossingCharacter::RevealClue);
 Input->BindAction("QuickLoad",IE_Pressed,this,&ACrossingCharacter::QuickLoad);
 Input->BindAxis("MoveForward",this,&ACrossingCharacter::MoveForward);
 Input->BindAxis("MoveRight",this,&ACrossingCharacter::MoveRight);
 Input->BindAxis("Turn",this,&ACrossingCharacter::TurnOpeningAware);
 Input->BindAxis("LookUp",this,&ACrossingCharacter::LookOpeningAware);
 Input->BindAction("Sprint",IE_Pressed,this,&ACrossingCharacter::StartSprint);
 Input->BindAction("Sprint",IE_Released,this,&ACrossingCharacter::StopSprint);
 Input->BindAction("Interact",IE_Pressed,this,&ACrossingCharacter::Interact);
 Input->BindAction("Intervene",IE_Pressed,this,&ACrossingCharacter::ChooseIntervene);
 Input->BindAction("Leave",IE_Pressed,this,&ACrossingCharacter::ChooseLeave);
 Input->BindAction("ThirdChoice",IE_Pressed,this,&ACrossingCharacter::ChooseThird);
}
bool ACrossingCharacter::CanMove() const {
 if(const auto* Opening=GetWorld()?GetWorld()->GetAuthGameMode<ACrossingOpeningGameMode>():nullptr)return !Opening->IsOpeningMenu()&&!Opening->IsOpeningCinematic()&&!Opening->IsOpeningMapOpen()&&!Opening->IsOpeningSettingsOpen()&&!Opening->IsOpeningTraversing();
 if(const auto* PC=Cast<ACrossingPlayerController>(Controller))if(PC->IsOverlayOpen())return false;
 const UGameInstance* GI=GetGameInstance();
 const UMarketStory* S=GI?GI->GetSubsystem<UMarketStory>():nullptr;
 return !S || S->GetStage()!=EMarketStage::Decision;
}
void ACrossingCharacter::TurnOpeningAware(float Value){
 if(const auto* GM=GetWorld()?GetWorld()->GetAuthGameMode<ACrossingOpeningGameMode>():nullptr){if(CanMove())AddControllerYawInput(Value*GM->GetOpeningLookScale());}
 else AddControllerYawInput(Value);
}
void ACrossingCharacter::LookOpeningAware(float Value){
 if(const auto* GM=GetWorld()?GetWorld()->GetAuthGameMode<ACrossingOpeningGameMode>():nullptr){if(CanMove())AddControllerPitchInput(Value*GM->GetOpeningLookScale());}
 else AddControllerPitchInput(Value);
}
void ACrossingCharacter::MoveForward(float Value) {
 if(Controller && CanMove()) AddMovementInput(FRotationMatrix(FRotator(0,Controller->GetControlRotation().Yaw,0)).GetUnitAxis(EAxis::X),Value);
}
void ACrossingCharacter::MoveRight(float Value) {
 if(Controller && CanMove()) AddMovementInput(FRotationMatrix(FRotator(0,Controller->GetControlRotation().Yaw,0)).GetUnitAxis(EAxis::Y),Value);
}
void ACrossingCharacter::StartSprint(){bSprintHeld=true;}
void ACrossingCharacter::StopSprint(){bSprintHeld=false;GetCharacterMovement()->MaxWalkSpeed=WalkSpeed;}
void ACrossingCharacter::StartJump(){if(CanMove())Jump();}
void ACrossingCharacter::ReleaseJump(){StopJumping();}
bool ACrossingCharacter::IsInAir()const{return GetCharacterMovement()->IsFalling();}
void ACrossingCharacter::ZoomCamera(float Value){if(GetWorld()&&GetWorld()->GetAuthGameMode<ACrossingOpeningGameMode>()&&!CanMove())return;if(!FMath::IsNearlyZero(Value))DesiredCameraDistance=FMath::Clamp(DesiredCameraDistance-Value*35.f,220.f,540.f);}
void ACrossingCharacter::ResetCamera(){if(GetWorld()&&GetWorld()->GetAuthGameMode<ACrossingOpeningGameMode>()&&!CanMove())return;DesiredCameraDistance=310.f;if(Controller)Controller->SetControlRotation(FRotator(-8.f,GetActorRotation().Yaw,0.f));}
void ACrossingCharacter::SetStatus(const FText& Text){StatusMessage=Text;StatusSeconds=3.f;}
FText ACrossingCharacter::GetStatusMessage()const{return StatusSeconds>0.f?StatusMessage:FText::GetEmpty();}
void ACrossingCharacter::RestartAdventure(){
 if(GetWorld()&&GetWorld()->GetAuthGameMode<ACrossingOpeningGameMode>())return;

 if(auto* GI=GetGameInstance())if(auto* D=GI->GetSubsystem<UCrossingChapterDirector>()){
  if(D->RestartChapters())SetStatus(NSLOCTEXT("CrossingUI","Restarted","Adventure restarted"));
 }
}
float ACrossingCharacter::GetGroundSpeed() const{return GetVelocity().Size2D();}
bool ACrossingCharacter::ApplyAppearance(USkeletalMesh* Body,TSubclassOf<UAnimInstance> Animation){
 if(!Body||!Body->GetSkeleton())return false;
 if(Animation){if(const auto* BP=Cast<UAnimBlueprintGeneratedClass>(Animation.Get()))if(BP->GetTargetSkeleton()!=Body->GetSkeleton())return false;}
 GetMesh()->SetSkeletalMesh(Body);
 TArray<UStaticMeshComponent*> Parts; GetComponents<UStaticMeshComponent>(Parts);
 PreviewLimbs.Reset();
 for(auto* Part:Parts) if(Part->ComponentHasTag(TEXT("CrossingPreviewBody"))) Part->DestroyComponent();
 GetMesh()->SetAnimInstanceClass(Animation);
 return true;
}
void ACrossingCharacter::Interact(){
 if(GetWorld()&&GetWorld()->GetAuthGameMode<ACrossingOpeningGameMode>())return;

 if(!CanMove()||!GetWorld())return;
 if(const auto* PC=Cast<ACrossingPlayerController>(Controller))if(PC->IsOverlayOpen())return;
 AMarketEncounter* Best=nullptr;
 float Distance=MAX_flt;
 for(TActorIterator<AMarketEncounter> It(GetWorld());It;++It){
 const float D=FVector::DistSquared(GetActorLocation(),It->GetActorLocation());
 const float Range=FMath::Min(InteractionRange,It->EncounterZone->GetScaledSphereRadius());
 if(D<=FMath::Square(Range)&&D<=Distance){Best=*It;Distance=D;}
 }
 if(Best&&Best->TryObserve(this)){GetCharacterMovement()->StopMovementImmediately();return;}
 if(auto* Object=FindInspectable()){
  const FText Result=Object->Inspect(this);
  if(!Result.IsEmpty()){
   SetStatus(Result);
   if(IsChallengeActive())Challenge->Submit();
  }
 }
}
ACrossingInspectable* ACrossingCharacter::FindInspectable()const{
 if(!GetWorld())return nullptr;
 ACrossingInspectable* Best=nullptr;float Distance=FMath::Square(InteractionRange);
 for(TActorIterator<ACrossingInspectable> It(GetWorld());It;++It){
  const float D=FVector::DistSquared(GetActorLocation(),It->GetActorLocation());
  if(D<=Distance&&It->CanInspect(this)){Best=*It;Distance=D;}
 }
 return Best;
}
void ACrossingCharacter::ChooseIntervene(){
 if(GetWorld()&&GetWorld()->GetAuthGameMode<ACrossingOpeningGameMode>())return;
if(const auto* PC=Cast<ACrossingPlayerController>(Controller))if(PC->IsOverlayOpen())return;if(auto* GI=GetGameInstance())if(auto* D=GI->GetSubsystem<UCrossingChapterDirector>())D->ChooseIndex(0);}
void ACrossingCharacter::ChooseLeave(){
 if(GetWorld()&&GetWorld()->GetAuthGameMode<ACrossingOpeningGameMode>())return;
if(const auto* PC=Cast<ACrossingPlayerController>(Controller))if(PC->IsOverlayOpen())return;if(auto* GI=GetGameInstance())if(auto* D=GI->GetSubsystem<UCrossingChapterDirector>())D->ChooseIndex(1);}
void ACrossingCharacter::ChooseThird(){
 if(GetWorld()&&GetWorld()->GetAuthGameMode<ACrossingOpeningGameMode>())return;
if(const auto* PC=Cast<ACrossingPlayerController>(Controller))if(PC->IsOverlayOpen())return;if(auto* GI=GetGameInstance())if(auto* D=GI->GetSubsystem<UCrossingChapterDirector>())D->ChooseIndex(2);}

void ACrossingCharacter::BeginPlay(){
 Super::BeginPlay();
 Challenge->OnResolved.AddDynamic(this,&ACrossingCharacter::ChallengeResolved);
 if(auto* GI=GetGameInstance())if(auto* Story=GI->GetSubsystem<UCrossingNarrative>())Story->OnNodeChanged.AddDynamic(this,&ACrossingCharacter::ResetOptionalActivities);
 GetCharacterMovement()->MaxWalkSpeed=WalkSpeed;
 if(AppearanceProfile&&!ApplyProfile(AppearanceProfile))UE_LOG(LogTemp,Warning,TEXT("Crossing appearance rejected: %s"),*GetName());
 if(!GetMesh()->GetSkeletalMeshAsset())BuildPreviewBody();
}
UStaticMeshComponent* ACrossingCharacter::AddPreviewPart(UStaticMesh* Shape,const FVector& Position,const FVector& Scale){
 if(!Shape)return nullptr;
 auto* Part=NewObject<UStaticMeshComponent>(this);
 AddInstanceComponent(Part);Part->ComponentTags.Add(TEXT("CrossingPreviewBody"));
 Part->SetupAttachment(RootComponent);Part->SetStaticMesh(Shape);
 Part->SetRelativeLocation(Position);Part->SetRelativeScale3D(Scale);
 Part->SetCollisionEnabled(ECollisionEnabled::NoCollision);
 Part->RegisterComponent();return Part;
}
void ACrossingCharacter::BuildPreviewBody(){
 // Temporary articulated proxy for testing movement, not realistic character art.
 const float Feet=-GetCapsuleComponent()->GetUnscaledCapsuleHalfHeight();
 AddPreviewPart(PreviewSphere,FVector(0,0,Feet+155),FVector(.30,.27,.30));
 AddPreviewPart(PreviewCube,FVector(0,0,Feet+112),FVector(.25,.40,.55));
 for(float Side:{-1.f,1.f}){
  PreviewLimbs.Add(AddPreviewPart(PreviewCube,FVector(0,Side*25,Feet+100),FVector(.15,.15,.58)));
  PreviewLimbs.Add(AddPreviewPart(PreviewCube,FVector(0,Side*11,Feet+40),FVector(.18,.18,.76)));
 }
}
float ACrossingCharacter::GetCrossingTraversalProgress()const{
 const auto* GM=GetWorld()?GetWorld()->GetAuthGameMode<ACrossingOpeningGameMode>():nullptr;
 return GM?GM->GetOpeningTraversalProgress():0.f;
}
void ACrossingCharacter::Tick(float DeltaSeconds){
 Super::Tick(DeltaSeconds);
 StatusSeconds=FMath::Max(0.f,StatusSeconds-DeltaSeconds);
 RevealRemaining=FMath::Max(0.f,RevealRemaining-DeltaSeconds);
 RevealCooldown=FMath::Max(0.f,RevealCooldown-DeltaSeconds);
 GetCharacterMovement()->MaxWalkSpeed=bSprintHeld&&CanMove()?SprintSpeed:WalkSpeed;
 CameraBoom->TargetArmLength=FMath::FInterpTo(CameraBoom->TargetArmLength,DesiredCameraDistance,DeltaSeconds,10.f);
 const bool bAir=IsInAir();
 LandingRemaining=CrossingOpeningMotion::Decay(LandingRemaining,DeltaSeconds);
 if(bWasMotionAirborne&&!bAir)LandingRemaining=.18f;
 bWasMotionAirborne=bAir;
 const float Speed=GetGroundSpeed();
 const auto* Opening=GetWorld()?GetWorld()->GetAuthGameMode<ACrossingOpeningGameMode>():nullptr;
 if(Opening)CurrentMotionState=Opening->GetOpeningMotionState(bAir,GetVelocity().Z,Speed,bSprintHeld,LandingRemaining);
 else CurrentMotionState=static_cast<int32>(CrossingOpeningMotion::Select(false,false,bAir,GetVelocity().Z,Speed,bSprintHeld,LandingRemaining,0,0,0,0));
 if(PreviewLimbs.Num()==4){
  const float Weight=FMath::Clamp(Speed/FMath::Max(WalkSpeed,1.f),0.f,1.f);
  if(Speed>5.f&&!IsInAir())PreviewPhase+=DeltaSeconds*(bSprintHeld?12.f:8.f);
  const float Swing=IsInAir()?0.f:FMath::Sin(PreviewPhase)*28.f*Weight;
  float Angles[]={Swing,-Swing,-Swing,Swing};
  // Stylized proxy poses only; existing rigged assets retain their own graph.
  if(Opening)switch(static_cast<CrossingOpeningMotion::Pose>(CurrentMotionState)){
   case CrossingOpeningMotion::Pose::Idle:Angles[0]=Angles[1]=Angles[2]=Angles[3]=0;break;
   case CrossingOpeningMotion::Pose::Climb:Angles[0]=Angles[2]=-105.f;Angles[1]=Angles[3]=-35.f;break;
   case CrossingOpeningMotion::Pose::Vault:Angles[0]=Angles[2]=-60.f;Angles[1]=Angles[3]=35.f;break;
   case CrossingOpeningMotion::Pose::Cast:Angles[0]=Angles[2]=-75.f;break;
   case CrossingOpeningMotion::Pose::Guard:Angles[0]=Angles[2]=-45.f;break;
   case CrossingOpeningMotion::Pose::Dodge:Angles[0]=Angles[2]=35.f;Angles[1]=Angles[3]=-30.f;break;
   case CrossingOpeningMotion::Pose::React:Angles[0]=Angles[2]=25.f;break;
   case CrossingOpeningMotion::Pose::Jump:case CrossingOpeningMotion::Pose::Fall:Angles[0]=Angles[2]=-30.f;Angles[1]=Angles[3]=20.f;break;
   case CrossingOpeningMotion::Pose::Land:Angles[0]=Angles[2]=-20.f;Angles[1]=Angles[3]=-15.f;break;
   default:break;
  }
  for(int32 I=0;I<4;++I)if(IsValid(PreviewLimbs[I].Get()))PreviewLimbs[I]->SetRelativeRotation(FRotator(Angles[I],0,0));
 }
}

bool ACrossingCharacter::ApplyProfile(UCrossingAppearanceProfile* Profile){
 if(!Profile)return false;
 USkeletalMesh* Body=nullptr;TSubclassOf<UAnimInstance> Animation;FString Error;
 if(!Profile->ResolveForRole(TEXT("Khaled"),Body,Animation,Error)){
  UE_LOG(LogTemp,Warning,TEXT("Khaled profile rejected: %s"),*Error);return false;
 }
 if(!ApplyAppearance(Body,Animation))return false;
 GetMesh()->SetRelativeTransform(Profile->MeshTransform);
 GetMesh()->SetForcedLOD(Profile->ForcedLOD);
 AppearanceProfile=Profile;return true;
}
void ACrossingCharacter::QuickSave(){
 if(GetWorld()&&GetWorld()->GetAuthGameMode<ACrossingOpeningGameMode>())return;
if(auto* GI=GetGameInstance())if(auto* D=GI->GetSubsystem<UCrossingChapterDirector>()){
 const bool bOK=D->SaveChapters(TEXT("QuickSave"));SetStatus(bOK?NSLOCTEXT("CrossingUI","Saved","Progress saved"):NSLOCTEXT("CrossingUI","SaveFailed","Save failed"));
}}
void ACrossingCharacter::QuickLoad(){
 if(GetWorld()&&GetWorld()->GetAuthGameMode<ACrossingOpeningGameMode>())return;
if(auto* GI=GetGameInstance())if(auto* D=GI->GetSubsystem<UCrossingChapterDirector>()){
 const bool bOK=D->LoadChapters(TEXT("QuickSave"));SetStatus(bOK?NSLOCTEXT("CrossingUI","Loaded","Progress loaded"):NSLOCTEXT("CrossingUI","LoadFailed","No compatible save found"));
}}

bool ACrossingCharacter::IsChallengeActive()const{return Challenge&&Challenge->IsChallengeRunning();}
float ACrossingCharacter::GetChallengeRemaining()const{return Challenge?Challenge->Remaining():0.f;}
void ACrossingCharacter::ResetOptionalActivities(FName Node){
 if(Challenge)Challenge->Cancel();
 ChallengeNode=NAME_None;RevealRemaining=0.f;RevealCooldown=0.f;
}
void ACrossingCharacter::TogglePracticeChallenge(){
 if(GetWorld()&&GetWorld()->GetAuthGameMode<ACrossingOpeningGameMode>())return;
 if(!Challenge||!CanMove())return;
 if(const auto* PC=Cast<ACrossingPlayerController>(Controller))if(PC->IsOverlayOpen())return;
 if(IsChallengeActive()){Challenge->Cancel();ChallengeNode=NAME_None;SetStatus(NSLOCTEXT("CrossingUI","PracticeCancelled","Practice cancelled"));return;}
 auto* GI=GetGameInstance();auto* Story=GI?GI->GetSubsystem<UCrossingNarrative>():nullptr;
 if(!Story)return;
 const auto N=Story->GetCurrentNode();
 // Optional challenge, restricted to locations with known inspectable props.
 if(N.Scene!=TEXT("OldHouse")&&N.Scene!=TEXT("Council")&&N.Scene!=TEXT("Cave")){
  SetStatus(NSLOCTEXT("CrossingUI","PracticeUnavailable","Practice is available in the old house, council and cave"));return;
 }
 if(Challenge->BeginChallenge(20.f)){
  ChallengeNode=N.Id;
  SetStatus(NSLOCTEXT("CrossingUI","PracticeStart","Inspect a nearby clue within 20 seconds"));
 }
}
void ACrossingCharacter::ChallengeResolved(bool bSuccess){
 ChallengeNode=NAME_None;
 SetStatus(bSuccess?NSLOCTEXT("CrossingUI","PracticeSuccess","Practice complete"):NSLOCTEXT("CrossingUI","PracticeExpired","Practice expired - retry anytime"));
}
void ACrossingCharacter::RevealClue(){
 if(GetWorld()&&GetWorld()->GetAuthGameMode<ACrossingOpeningGameMode>())return;
 if(!CanMove()||RevealCooldown>0.f)return;
 if(const auto* PC=Cast<ACrossingPlayerController>(Controller))if(PC->IsOverlayOpen())return;
 RevealRemaining=5.f;RevealCooldown=15.f;
 SetStatus(NSLOCTEXT("CrossingUI","Reveal","Clue sense active"));
}
