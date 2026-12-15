using UnrealBuildTool;
public class CrossingEditor : ModuleRules {
 public CrossingEditor(ReadOnlyTargetRules Target) : base(Target) {
  PCHUsage=PCHUsageMode.UseExplicitOrSharedPCHs;
  PrivateDependencyModuleNames.AddRange(new string[] {"Core","CoreUObject","Engine","Crossing","UnrealEd","AssetTools","AssetRegistry","AnimGraph","AnimGraphRuntime","BlueprintGraph","KismetCompiler","Json","JsonUtilities"});
 }
}
