import unittest
from summarize_khaled_source import summarize


class SourceAuditSummaryTests(unittest.TestCase):
    def fixture(self):
        return {"status":"source_mesh_inventory_complete","meshes":[
            {"object":"Mesh_Shirt","categories":["clothing"],"materials":["Polo"],"vertices":100,"polygons":80},
            {"object":"Mesh_Hair","categories":["hair"],"materials":["HairDark"],"vertices":200,"polygons":160},
            {"object":"Mesh_Body","categories":["body"],"materials":["Skin"],"vertices":500,"polygons":400},
            {"object":"Mesh_Unknown","categories":["unclassified"],"materials":[],"vertices":5,"polygons":3},
        ]}

    def test_separates_likely_clothing_hair_and_body(self):
        r=summarize(self.fixture())
        self.assertEqual([x["object"] for x in r["likely_clothing"]],["Mesh_Shirt"])
        self.assertEqual([x["object"] for x in r["likely_hair"]],["Mesh_Hair"])
        self.assertEqual([x["object"] for x in r["likely_body"]],["Mesh_Body"])

    def test_never_approves_or_hides_source_meshes(self):
        r=summarize(self.fixture())
        self.assertFalse(r["approved"])
        self.assertFalse(r["automatic_visibility_changes"])
        self.assertTrue(all(x["review_action"]=="inspect_manually" for x in r["all_meshes"]))

    def test_preserves_unknown_objects(self):
        r=summarize(self.fixture())
        self.assertEqual(r["unclassified"][0]["object"],"Mesh_Unknown")
        self.assertEqual(r["mesh_count"],4)

    def test_rejects_wrong_status(self):
        data=self.fixture(); data["status"]="failed"
        with self.assertRaisesRegex(ValueError,"Unexpected source audit status"):
            summarize(data)

    def test_rejects_empty_inventory(self):
        data=self.fixture(); data["meshes"]=[]
        with self.assertRaisesRegex(ValueError,"no mesh rows"):
            summarize(data)


if __name__=="__main__": unittest.main()
