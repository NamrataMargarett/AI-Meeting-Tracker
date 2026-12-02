from ai_module.risk.dependency_extractor import (
    extract_dependency_statement,
    link_dependency_to_tasks,
    link_dependency_semantically
)   
from ai_module.entity_resolution.semantic_matcher import semantic_similarity
def test_semantic_dependency_linking():

    dependency = {
        "task_description": "Login testing",
        "dependency_description": "the backend API"
    }

    tasks = [
        {
            "task_id": "T1",
            "description": "Develop backend API"
        },
        {
            "task_id": "T2",
            "description": "Test login module"
        },
        {
            "task_id": "T3",
            "description": "Design dashboard"
        }
    ]

    result = link_dependency_semantically(
        dependency,
        tasks,
        threshold=0.50
    )

    print()
    print("Semantic Dependency Linking:")
    print(result)

    assert result["task_id"] == "T2"
    assert result["depends_on"] == "T1"

    print()
    print("Semantic Dependency Linking Test Passed!")


def test_dependency_patterns():

    test_cases = [

        {
            "text": "The final design depends on the updated brand assets.",
            "task": "final design",
            "dependency": "updated brand assets"
        },

        {
            "text": "Login testing cannot start until the API is completed.",
            "task": "Login testing",
            "dependency": "API is completed"
        },

        {
            "text": "The dashboard is waiting for the brand assets.",
            "task": "dashboard",
            "dependency": "brand assets"
        },

        {
            "text": "The release is blocked because of the database migration.",
            "task": "release",
            "dependency": "database migration"
        }
    ]

    print("Dependency Pattern Tests:")
    print()

    for index, case in enumerate(test_cases, start=1):

        result = extract_dependency_statement(
            case["text"]
        )

        print(f"{index}. {case['text']}")
        print(f"   Extracted: {result}")

        assert result is not None

        assert (
            result["task_description"]
            == case["task"]
        )

        assert (
            result["dependency_description"]
            == case["dependency"]
        )

    print()
    print("All Dependency Pattern Tests Passed!")


def test_dependency_linking():

    dependency = {
        "task_description": "Login testing",
        "dependency_description": "the API"
    }

    tasks = [
        {
            "task_id": "T1",
            "description": "Payment API"
        },
        {
            "task_id": "T2",
            "description": "Login testing"
        }
    ]

    result = link_dependency_to_tasks(
        dependency,
        tasks
    )

    print()
    print("Dependency Linking:")
    print(result)

    assert result is not None
    assert result["task_id"] == "T2"
    assert result["depends_on"] == "T1"

    print()
    print("Dependency Linking Test Passed!")

def test_ambiguous_dependency_matching():

    query = "backend API development"

    task1 = "Develop backend API"
    task2 = "Implement backend API"

    score1 = semantic_similarity(query, task1)
    score2 = semantic_similarity(query, task2)

    print("\nAmbiguous Matching Diagnostic:")
    print(f"Query: {query}")
    print(f"Task 1: {task1} | Score: {score1:.4f}")
    print(f"Task 2: {task2} | Score: {score2:.4f}")
    print(f"Score Difference: {abs(score1 - score2):.4f}")

def test_near_duplicate_dependency_matching():

    dependency = {
        "task_description": "Integrate backend API into login module",
        "dependency_description": "the backend API"
    }

    tasks = [
        {
            "task_id": "T1",
            "description": "Develop backend API"
        },
        {
            "task_id": "T2",
            "description": "Implement backend API"
        },
        {
            "task_id": "T3",
            "description": "Integrate backend API into login module"
        },
        {
            "task_id": "T4",
            "description": "Test frontend dashboard"
        }
    ]

    result = link_dependency_semantically(
        dependency,
        tasks,
        threshold=0.50
    )

    print("\nNear-Duplicate Dependency Diagnostic:")
    print(result)
    
if __name__ == "__main__":

    
    test_dependency_patterns()
    test_dependency_linking()
    test_semantic_dependency_linking()
    print()
    print("All Dependency Tests Passed!")