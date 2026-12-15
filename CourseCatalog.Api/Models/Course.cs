using System.ComponentModel.DataAnnotations;

namespace CourseCatalog.Api.Models;

public class Course : IValidatableObject
{
    public int Id { get; set; }

    [Required(ErrorMessage = "Title is required.")]
    [StringLength(100, MinimumLength = 3, ErrorMessage = "Title must be between 3 and 100 characters.")]
    public string Title { get; set; } = string.Empty;

    public string? Description { get; set; }

    // Runs after the attributes pass: "   ab  " is 7 chars long but only 2 real characters.
    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (Title.Trim().Length < 3)
            yield return new ValidationResult(
                "Title must be at least 3 characters, not counting spaces.", [nameof(Title)]);
    }
}
